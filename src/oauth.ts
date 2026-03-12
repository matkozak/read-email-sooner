type OAuthBaseParams = {
	oauth_consumer_key: string;
	oauth_token?: string;
	oauth_version?: "1.0";
};

type OAuthSHA1 = OAuthBaseParams & {
	oauth_signature_method: "HMAC-SHA1" | "RSA-SHA1";
	oauth_timestamp: number;
	oauth_nonce: string;
};

type OAuthPlaintext = OAuthBaseParams & {
	oauth_signature_method: "PLAINTEXT";
};

export type OAuthParams = OAuthSHA1 | OAuthPlaintext;

function encodeRFC3986Component(component: string): string {
	// strict RFC 3986 encoding
	// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent#encoding_for_rfc3986
	return encodeURIComponent(component).replace(
		/[!'()*]/g,
		(c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
	);
}

export function objectToTupleArray(params: Record<string, unknown>) {
	return Object.entries(params).map(([k, v]) => [k, String(v)] as [string, string]);
}

export function generateOAuthParams(consumer_key: string, token: string) {
	const params: OAuthParams = {
		oauth_timestamp: Math.floor(Date.now() / 1000),
		oauth_signature_method: "HMAC-SHA1",
		oauth_nonce: crypto.randomUUID(),
		oauth_consumer_key: consumer_key,
		oauth_token: token,
		oauth_version: "1.0",
	};
	return objectToTupleArray(params);
}

export function buildParamString(params: [string, string][]) {
	return params
		.map(([k, v]) => `${encodeRFC3986Component(k)}=${encodeRFC3986Component(v)}`)
		.sort()
		.join("&");
}

export function buildBaseString(method: string, url: string, param_string: string) {
	// add params to host
	// assume they are encoded or at least valid?
	const parsed = new URL(url);
	return `${method}&${encodeRFC3986Component(
		parsed.origin + parsed.pathname,
	)}&${encodeRFC3986Component(param_string)}`;
}

export async function signBaseString(
	base_string: string,
	client_secret: string,
	token_secret: string,
) {
	const bytes = new TextEncoder().encode(base_string);
	const secret_bytes = new TextEncoder().encode(
		`${encodeRFC3986Component(client_secret)}&${encodeRFC3986Component(token_secret)}`,
	);
	const key = await crypto.subtle.importKey(
		"raw",
		secret_bytes,
		{ name: "HMAC", hash: "SHA-1" },
		false,
		["sign"],
	);
	const signature = await crypto.subtle.sign("HMAC", key, bytes);
	return btoa(String.fromCharCode(...new Uint8Array(signature)));
}
