import { it, expect } from "vitest";
import { PNG } from "./helpers.js";
import { pngInfo, crc32 } from "../src/png.js";
it("validates chunks instead of accepting a PNG-looking envelope", () => {
  expect(pngInfo(PNG).width).toBe(1);
  const corrupted = Buffer.from(PNG);
  corrupted[40] ^= 1;
  expect(() => pngInfo(corrupted)).toThrow("valid chunks");
  expect(() =>
    pngInfo(Buffer.concat([PNG.subarray(0, 33), PNG.subarray(-12)])),
  ).toThrow();
});

it("uses the standard CRC32 value on sliced buffers", () => {
  expect(crc32(Buffer.from("x123456789y").subarray(1, -1))).toBe(0xcbf43926);
});
it("rejects non-ASCII chunk names even with a matching CRC", () => {
  const invalid = Buffer.from(PNG);
  invalid[37] |= 128;
  invalid.writeUInt32BE(crc32(invalid.subarray(37, -16)), invalid.length - 16);
  expect(() => pngInfo(invalid)).toThrow("valid chunks");
});
