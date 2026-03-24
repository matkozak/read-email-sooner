import PostalMime from "postal-mime";

export type EmailMetadata = {
	from: string;
	subject: string;
	date: string;
};

export function serve(doc: string, metadata: EmailMetadata | null) {
	const html = `<!DOCTYPE html>
		<html><head>
			<meta charset="utf-8">
			<meta name="author" content="${metadata!.from}">
			<title>${metadata!.subject}</title>
		</head><body>
			${doc}
		</body></html>`;
	return new Response(html, {
		headers: { "Content-Type": "text/html;charset=utf-8" },
	});
}

export async function parseEmail(message: ForwardableEmailMessage) {
	const rawEmail = await new Response(message.raw).text();
	const parsed = await PostalMime.parse(rawEmail);
	const body = parsed.html ?? parsed.text ?? "nothing";

	// whatever light processing we want
	const doc = body.trim();

	const metadata: EmailMetadata = {
		from: parsed?.from?.name ?? parsed?.from?.address ?? message.from ?? "unknown",
		subject: parsed.subject ?? "untitled",
		date: parsed.date ?? new Date().toISOString(),
	};
	return { doc, metadata };
}
