import { describe, it, expect } from "vitest";
import {
	buildBaseString,
	buildParamString,
	OAuthParams,
	objectToTupleArray,
	signBaseString,
} from "../src/oauth";

describe("OAuth HMAC-SHA1 signature (RFC 5849 Section 3)", () => {
	const method = "POST";
	const uri = "http://example.com/request";
	const clientSecret = "j49sk3j29djd";
	const tokenSecret = "dh893hdasih9";
	const oauth_params: OAuthParams = {
		oauth_signature_method: "HMAC-SHA1",
		oauth_consumer_key: "9djdj82h48djs9d2",
		oauth_token: "kkk9d7dh3k39sjv7",
		oauth_timestamp: 137131201,
		oauth_nonce: "7d8f3e4a",
	};
	// [string, string] array allows for duplicate parameters
	const other_params: [string, string][] = [
		["b5", "=%3D"],
		["a3", "a"],
		["c@", ""],
		["a2", "r b"],
		["c2", ""],
		["a3", "2 q"],
	];
	const paramString = buildParamString([
		...objectToTupleArray(oauth_params),
		...other_params,
	]);
	const baseString = buildBaseString(method, uri, paramString);
	it("constructs a parameter string", () => {
		expect(paramString).toBe(
			"a2=r%20b&a3=2%20q&a3=a&b5=%3D%253D&c%40=&c2=&oauth_consumer_key=9djdj82h48djs9d2&oauth_nonce=7d8f3e4a&oauth_signature_method=HMAC-SHA1&oauth_timestamp=137131201&oauth_token=kkk9d7dh3k39sjv7",
		);
	});
	it("constructs a base string", () => {
		expect(baseString).toBe(
			"POST&http%3A%2F%2Fexample.com%2Frequest&a2%3Dr%2520b%26a3%3D2%2520q%26a3%3Da%26b5%3D%253D%25253D%26c%2540%3D%26c2%3D%26oauth_consumer_key%3D9djdj82h48djs9d2%26oauth_nonce%3D7d8f3e4a%26oauth_signature_method%3DHMAC-SHA1%26oauth_timestamp%3D137131201%26oauth_token%3Dkkk9d7dh3k39sjv7",
		);
	});
	it("signs a base string (HMAC-SHA1)", async () => {
		console.log(clientSecret);
		console.log(tokenSecret);
		console.log(baseString);

		const sig = await signBaseString(baseString, clientSecret, tokenSecret);
		expect(sig).toBe("r6/TJjbCOr97/+UU0NsvSne7s5g="); // errata version
	});
});
