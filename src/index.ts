import { parseEmail, serve, EmailMetadata } from "./email";

export default {
	async fetch(request, env, ctx): Promise<Response> {
		// get request
		const url = new URL(request.url);
		const key = url.pathname.slice(1);

		// root
		if (key === "") {
			return new Response("ok");
		}

		// get doc from KV
		const { value, metadata } = await env.EMAIL_KV.getWithMetadata<EmailMetadata>(key);

		// serve response
		if (!value) {
			return new Response("not found", { status: 404 });
		} else {
			return serve(value, metadata);
		}
	},

	async email(message, env, ctx) {
		// get data
		const key = crypto.randomUUID();
		const { doc, metadata } = await parseEmail(message);

		// save to KV
		await env.EMAIL_KV.put(key, doc, { metadata, expirationTtl: 3600 });

		// call Instapaper API
		const credentials = btoa(`${env.INSTAPAPER_USERNAME}:${env.INSTAPAPER_PASSWORD}`);
		await fetch("https://www.instapaper.com/api/add", {
			method: "POST",
			headers: { Authorization: `Basic ${credentials}` },
			body: new URLSearchParams({
				url: `${env.WORKER_URL}/${key}`,
				title: metadata.subject,
			}),
		});
	},
} satisfies ExportedHandler<Env>;
