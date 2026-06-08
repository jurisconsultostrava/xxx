import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { query } = await req.json();
    if (!query) return Response.json({ error: 'query required' }, { status: 400 });

    // Search ARLIS.am - Armenian Legal Information System
    const searchUrl = `https://www.arlis.am/DocumentView.aspx?docid=1`;
    
    // Use LLM with web search to find relevant Armenian law
    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `You are a legal expert on Armenian law. The user needs information about the following legal topic under Armenian jurisdiction:

"${query}"

Please search and provide:
1. Relevant Armenian laws and legal acts (with their numbers and dates)
2. Key provisions applicable to this case
3. Source: cite from ARLIS.am (Armenian Legal Information System at https://www.arlis.am/) where possible
4. Brief practical summary in Czech language

Focus on accuracy and cite specific legal sources from Armenian legislation.`,
      add_context_from_internet: true,
      model: "gemini_3_pro"
    });

    return Response.json({ content: result, source: "ARLIS.am" });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});