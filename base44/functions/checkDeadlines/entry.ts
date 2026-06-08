import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const today = new Date();
    const in7days = new Date(today);
    in7days.setDate(in7days.getDate() + 7);

    const todayStr = today.toISOString().split('T')[0];
    const in7daysStr = in7days.toISOString().split('T')[0];

    // Get documents with deadlines in next 7 days
    const allDocs = await base44.asServiceRole.entities.Document.list('-deadline', 200);
    const approaching = allDocs.filter(doc => {
      if (!doc.deadline || doc.status === 'resolved' || doc.status === 'archived') return false;
      return doc.deadline >= todayStr && doc.deadline <= in7daysStr;
    });

    if (approaching.length === 0) return Response.json({ checked: allDocs.length, notified: 0 });

    const admins = await base44.asServiceRole.entities.User.list();
    const targets = admins.filter(u => u.role === 'admin' || u.role === 'user');

    let notified = 0;

    for (const doc of approaching) {
      const deadline = new Date(doc.deadline);
      const diffDays = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));
      const urgencyLabel = diffDays === 0 ? 'DNES' : diffDays === 1 ? 'ZÍTRA' : `za ${diffDays} dní`;

      // Check if we already sent notification today for this doc
      const existing = await base44.asServiceRole.entities.Notification.filter({
        document_id: doc.id,
        type: 'deadline_approaching',
      });

      const todayNotif = existing.find(n => n.created_date?.startsWith(todayStr));
      if (todayNotif) continue;

      const title = `⏰ Blíží se lhůta: ${doc.title}`;
      const message = `Lhůta dokumentu "${doc.title}" vyprší ${urgencyLabel} (${doc.deadline}).${doc.sender ? ` Odesílatel: ${doc.sender}.` : ''}`;

      for (const user of targets) {
        await base44.asServiceRole.entities.Notification.create({
          title,
          message,
          type: 'deadline_approaching',
          document_id: doc.id,
          document_title: doc.title,
          is_read: false,
          user_email: user.email,
        });

        await base44.asServiceRole.integrations.Core.SendEmail({
          to: user.email,
          subject: title,
          body: `<div style="font-family:sans-serif;max-width:600px;margin:0 auto">
            <div style="background:#1e3a5f;color:white;padding:24px;border-radius:8px 8px 0 0">
              <h2 style="margin:0">⚖️ LEGAL AI – Blíží se lhůta</h2>
            </div>
            <div style="background:#fff;border:1px solid #e5e7eb;padding:24px;border-radius:0 0 8px 8px">
              <div style="background:#fffbeb;border-left:4px solid #d97706;padding:16px;border-radius:4px;margin-bottom:20px">
                <strong style="color:#d97706">⏰ Lhůta vyprší: ${urgencyLabel.toUpperCase()}</strong>
              </div>
              <h3 style="margin:0 0 8px">${doc.title}</h3>
              ${doc.sender ? `<p style="color:#6b7280;margin:4px 0">Od: ${doc.sender}</p>` : ''}
              <p style="color:#d97706;margin:4px 0">Termín: <strong>${doc.deadline}</strong></p>
              ${doc.amount ? `<p style="color:#6b7280;margin:4px 0">💰 Částka: ${doc.amount} ${doc.currency || 'CZK'}</p>` : ''}
              ${doc.summary ? `<p style="margin:16px 0;color:#374151">${doc.summary}</p>` : ''}
            </div>
          </div>`,
        });
      }
      notified++;
    }

    return Response.json({ checked: allDocs.length, approaching: approaching.length, notified });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});