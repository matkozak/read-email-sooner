import { parseEmail, serve, skipReason, EmailMetadata } from "./email";

const KV_TTL_SECONDS = 30 * 24 * 60 * 60;

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);
		const key = url.pathname.slice(1);
		if (key === "") {
			return new Response("ok");
		}
		const { value, metadata } = await env.EMAIL_KV.getWithMetadata<EmailMetadata>(key);
		if (!value) {
			return new Response("not found", { status: 404 });
		} else {
			return serve(value, metadata);
		}
	},

	async email(message, env, ctx) {
		const key = crypto.randomUUID();

		if (env.FILTER_SENDERS) {
			const domain = message.from.split("@").pop()?.toLowerCase() ?? "";
			const allowed = env.ALLOWED_DOMAINS.some(
				(d) => domain === d || domain.endsWith("." + d),
			);
			if (!allowed) {
				message.setReject("not allowed");
				return;
			}
		}

		const { doc, metadata } = await parseEmail(message);
		const reason = skipReason(doc, metadata);
		if (reason) {
			console.log(`skipped (${reason}): ${metadata.from} - ${metadata.subject}`);
			return;
		}
		await env.EMAIL_KV.put(key, doc, { metadata, expirationTtl: KV_TTL_SECONDS });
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
