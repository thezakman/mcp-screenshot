import { bench } from "vitest";
import { deflateSync } from "node:zlib";
import { CaptureService } from "../src/capture.js";
import { crc32, pngInfo } from "../src/png.js";

function chunk(name: string, payload: Buffer) {
  const bytes = Buffer.alloc(payload.length + 12);
  bytes.writeUInt32BE(payload.length);
  bytes.write(name, 4);
  payload.copy(bytes, 8);
  bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), bytes.length - 4);
  return bytes;
}
// Uncompressed RGB deliberately exercises large-file processing without screen access.
const width = 3840,
  height = 2160;
const header = Buffer.alloc(13);
header.writeUInt32BE(width);
header.writeUInt32BE(height, 4);
header[8] = 8;
header[9] = 2;
const png = Buffer.concat([
  Buffer.from("89504e470d0a1a0a", "hex"),
  chunk("IHDR", header),
  chunk(
    "IDAT",
    deflateSync(Buffer.alloc((width * 3 + 1) * height), { level: 0 }),
  ),
  chunk("IEND", Buffer.alloc(0)),
]);
const service = new CaptureService(
  undefined,
  {
    status: async () => ({
      platform: "darwin",
      screenRecording: true,
      accessibility: false,
    }),
    windows: async () => [],
    displays: async () => [
      {
        display: 1,
        id: 1,
        main: true,
        width,
        height,
        bounds: { x: 0, y: 0, width, height },
      },
    ],
    capture: async () => png,
  },
  "",
);
const options = {
  iterations: 5,
  time: 500,
  warmupIterations: 1,
  warmupTime: 50,
};
bench(
  "4K PNG validation and SHA-256",
  () => {
    pngInfo(png);
  },
  options,
);
bench(
  "4K local preview with simulated display",
  async () => {
    await service.localPreview({ display: 1 });
  },
  options,
);
