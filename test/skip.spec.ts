import { describe, it, expect } from "vitest";
import { skipReason, EmailMetadata } from "../src/email";

const meta = (subject: string): EmailMetadata => ({
	from: "Someone",
	subject,
	date: "2026-12-14T00:00:00.000Z",
});

describe("skipReason", () => {
	it("keeps a full free post, even one that talks about paywalls", () => {
		const doc =
			"<p>We're bringing that post out from behind the paywall.</p><a>Upgrade to paid</a>";
		expect(skipReason(doc, meta("What I learned"))).toBeNull();
	});

	it("skips Substack paywalled previews", () => {
		const doc =
			'<p>Teaser...</p><div class="paywall" data-component-name="Paywall" role="region"></div>';
		expect(skipReason(doc, meta("The case for something"))).toBe("paywalled preview");
	});

	it("skips receipts", () => {
		const doc = "<p>This is your receipt for invoice #ABC-0026 on Dec 5, 2026.</p>";
		expect(skipReason(doc, meta("Thank you for supporting us"))).toBe("receipt");
	});

	it("skips open threads by subject", () => {
		expect(skipReason("<p>hi</p>", meta("Open Thread 463"))).toBe("open thread");
	});

	it("skips Money Stuff podcast episodes but keeps the newsletter", () => {
		const podcast = "<p>You can email us at moneypod@bloomberg.net.</p>";
		expect(skipReason(podcast, meta("Money Stuff: Alpha Never Sleeps"))).toBe(
			"podcast announcement",
		);
		const newsletter =
			"<p>Subscribe to Money Stuff: The Podcast wherever you get your podcasts.</p>";
		expect(
			skipReason(newsletter, meta("Money Stuff: What If the Stocks Are Fake?")),
		).toBeNull();
	});
});
