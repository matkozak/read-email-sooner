/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Bind resources to your worker in `wrangler.jsonc`. After adding bindings, a type definition for the
 * `Env` object can be regenerated with `npm run cf-typegen`.
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */
import PostalMime from "postal-mime";

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);
		const key = url.pathname.slice(1);
		console.log(key);
		const { value, metadata } = await env.EMAIL_KV.getWithMetadata(key);
		if (!value) {
			return new Response("Not found", { status: 404 });
		}
		const html = `
			<!DOCTYPE html>
			<html>
				<head>
					<meta charset="utf-8">
				</head>
				<body>
					${value}
				</body>
			</html>`;
		return new Response(html, {
			headers: { "Content-Type": "text/html;charset=utf-8" },
		});
	},
	async email(message, env, ctx) {
		const rawEmail = await new Response(message.raw).text();
		const parsed = await PostalMime.parse(rawEmail);

		// parsed.text  — plaintext body (or null)
		// parsed.html  — HTML body (or null)
		// parsed.attachments — array of { filename, mimeType, content }
		// parsed.subject, parsed.from, parsed.to, parsed.date, etc.

		const body = parsed.text ?? parsed.html ?? "";

		// whatever light processing want
		const processed = body.trim();

		const key = crypto.randomUUID();
		console.log(key);
		console.log(processed);
		await env.EMAIL_KV.put(key, processed, {
			metadata: {
				from: message.from,
				to: message.to,
				subject: parsed.subject,
				date: parsed.date,
			},
		});
	},
} satisfies ExportedHandler<Env>;
