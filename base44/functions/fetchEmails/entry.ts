import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

// IMAP client using imapflow
import { ImapFlow } from 'npm:imapflow@1.0.169';

const TRIAGE_PROMPT = `Jsi LEGAL AI – pokročilý právní asistent specializující se na české a evropské právo.

Analyzuj tento email a vrať strukturovaná data:
- title: stručný název/předmět
- document_type: vždy "EMAIL"
- priority: urgent / important / delegate / low
  - urgent: právní lhůty do 7 dnů, faktury po splatnosti, soudní výzvy, exekuce, platební rozkazy
  - important: lhůty do 30 dnů, smlouvy k podpisu, daňové povinnosti, kontroly
  - delegate: rutinní záležitosti, odpovědi do 48h
  - low: informační zprávy, newslettery, potvrzení
- legal_relevance: SOUD / ÚŘAD / DAŇ / SMLOUVA / EXEKUCE / INSOLVENCE / INFO / PRÁVNÍ RIZIKO
- sender: jméno odesílatele
- summary: 1-2 věty o obsahu
- deadline: datum lhůty ve formátu YYYY-MM-DD nebo null
- amount: finanční částka jako číslo nebo null
- currency: CZK / EUR / USD nebo null`;

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { limit = 20, onlyUnseen = true, imap_host, imap_port, imap_user, imap_password } = body;

    // Prefer payload credentials, fallback to env vars
    const host = imap_host || Deno.env.get('IMAP_HOST');
    const port = parseInt(imap_port || Deno.env.get('IMAP_PORT') || '993');
    const imapUser = imap_user || Deno.env.get('IMAP_USER');
    const password = imap_password || Deno.env.get('IMAP_PASSWORD');

    if (!host || !imapUser || !password) {
      return Response.json({ error: 'IMAP credentials not configured.' }, { status: 400 });
    }

    const client = new ImapFlow({
      host,
      port,
      secure: port === 993,
      auth: { user: imapUser, pass: password },
      logger: false,
    });

    await client.connect();

    const emails = [];

    await client.mailboxOpen('INBOX');

    const searchCriteria = onlyUnseen ? { unseen: true } : { all: true };
    const messages = await client.search(searchCriteria);
    const uids = messages.slice(-limit);

    for await (const msg of client.fetch(uids, { envelope: true, bodyStructure: true, source: true })) {
      const raw = msg.source?.toString() || '';

      // Extract plain text body from raw email
      let body = '';
      const bodyMatch = raw.match(/\r?\n\r?\n([\s\S]*)/);
      if (bodyMatch) {
        body = bodyMatch[1]
          .replace(/<[^>]+>/g, ' ')
          .replace(/=\r?\n/g, '')
          .replace(/=[0-9A-Fa-f]{2}/g, (m) => String.fromCharCode(parseInt(m.slice(1), 16)))
          .substring(0, 3000);
      }

      emails.push({
        uid: msg.uid,
        subject: msg.envelope?.subject || '(bez předmětu)',
        from: msg.envelope?.from?.[0]?.address || '',
        fromName: msg.envelope?.from?.[0]?.name || '',
        date: msg.envelope?.date?.toISOString() || new Date().toISOString(),
        body: body.trim(),
      });
    }

    await client.logout();

    if (emails.length === 0) {
      return Response.json({ processed: 0, message: 'Žádné nové e-maily k zpracování.' });
    }

    // Triage session
    const session = await base44.asServiceRole.entities.TriageSession.create({
      name: `E-mail triage ${new Date().toLocaleDateString('cs-CZ')} (${emails.length} zpráv)`,
      total_documents: emails.length,
      status: 'processing',
    });

    let processed = 0;
    const createdDocs = [];

    for (const email of emails) {
      const emailText = `Předmět: ${email.subject}\nOd: ${email.fromName} <${email.from}>\nDatum: ${email.date}\n\nObsah:\n${email.body}`;

      const analysis = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `${TRIAGE_PROMPT}\n\nEmail:\n${emailText}`,
        response_json_schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            document_type: { type: 'string' },
            priority: { type: 'string' },
            legal_relevance: { type: 'string' },
            sender: { type: 'string' },
            summary: { type: 'string' },
            deadline: { type: 'string' },
            amount: { type: 'number' },
            currency: { type: 'string' },
          },
        },
      });

      const doc = await base44.asServiceRole.entities.Document.create({
        title: analysis?.title || email.subject,
        document_type: 'EMAIL',
        priority: analysis?.priority || 'low',
        legal_relevance: analysis?.legal_relevance || 'INFO',
        sender: analysis?.sender || `${email.fromName} <${email.from}>`,
        summary: analysis?.summary || '',
        deadline: analysis?.deadline || undefined,
        amount: analysis?.amount || undefined,
        currency: analysis?.currency || 'CZK',
        status: 'analyzed',
        triage_session_id: session.id,
        notes: `Importováno z e-mailu ${email.date}`,
      });

      createdDocs.push(doc);
      processed++;
    }

    // Update session
    const urgentCount = createdDocs.filter(d => d.priority === 'urgent').length;
    const importantCount = createdDocs.filter(d => d.priority === 'important').length;

    await base44.asServiceRole.entities.TriageSession.update(session.id, {
      status: 'completed',
      urgent_count: urgentCount,
      important_count: importantCount,
      delegate_count: createdDocs.filter(d => d.priority === 'delegate').length,
      low_count: createdDocs.filter(d => d.priority === 'low').length,
    });

    return Response.json({
      processed,
      session_id: session.id,
      urgent: urgentCount,
      important: importantCount,
      message: `Zpracováno ${processed} e-mailů. ${urgentCount} urgentních.`,
    });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});