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

/** Why an email isn't worth reading later, or null if it should be kept. */
export function skipReason(doc: string, metadata: EmailMetadata): string | null {
	// Substack renders this block only when the post is cut off for free subscribers
	if (doc.includes('data-component-name="Paywall"')) return "paywalled preview";
	if (doc.includes("This is your receipt for invoice")) return "receipt";
	if (metadata.subject.startsWith("Open Thread")) return "open thread";
	// Money Stuff podcast episodes don't always say so in the subject
	if (doc.includes("moneypod@bloomberg.net")) return "podcast announcement";
	return null;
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
