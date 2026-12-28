// Run after building on macOS. Only synthetic pixels are used.
import AppKit
import Foundation

func verify() throws {
  let helper = URL(fileURLWithPath: CommandLine.arguments.dropFirst().first ?? "dist/native/windows").standardizedFileURL
  let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
  try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: false)
  defer { try? FileManager.default.removeItem(at: folder) }
  let source = folder.appendingPathComponent("source.png")
  let width = 80, height = 48
  let space = CGColorSpace(name: CGColorSpace.sRGB)!
  func bitmap() -> CGContext {
    CGContext(data: nil, width: width, height: height, bitsPerComponent: 8,
      bytesPerRow: width * 4, space: space,
      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  }
  let bounds = CGRect(x: 0, y: 0, width: width, height: height)
  let fixture = bitmap()
  fixture.setFillColor(red: 1, green: 1, blue: 1, alpha: 1)
  fixture.fill(bounds)
  fixture.clear(CGRect(x: 30, y: 32, width: 4, height: 4))
  try NSBitmapImageRep(cgImage: fixture.makeImage()!).representation(using: .png, properties: [:])!.write(to: source)
  func mask(_ style: String, _ coverage: String = "full") -> [String: Any] {
    ["region": ["x": 0.125, "y": 0.125, "width": 0.5, "height": 0.25],
     "style": style, "coverage": coverage]
  }
  func render(_ masks: [[String: Any]]) throws -> [UInt8] {
    let output = folder.appendingPathComponent(UUID().uuidString + ".png")
    let run = Process()
    run.executableURL = helper
    run.arguments = ["redact", source.path, output.path,
      String(decoding: try JSONSerialization.data(withJSONObject: masks), as: UTF8.self)]
    run.standardOutput = FileHandle.nullDevice
    try run.run()
    run.waitUntilExit()
    guard run.terminationStatus == 0, let image = NSBitmapImageRep(data: try Data(contentsOf: output))?.cgImage,
          image.width == width, image.height == height else {
      throw NSError(domain: "Native render failed for \(masks)", code: 1)
    }
    let decoded = bitmap()
    decoded.draw(image, in: bounds)
    return Array(UnsafeBufferPointer(start: decoded.data!.assumingMemoryBound(to: UInt8.self),
      count: width * height * 4))
  }
  func check(_ data: [UInt8], _ columns: Range<Int>, _ name: String, mixed: Bool = false) throws {
    var filtered = false
    for y in 0..<height {
      for x in 0..<width {
        let offset = (y * width + x) * 4
        let pixel = Array(data[offset..<(offset + 4)])
        let covered = columns.contains(x) && (6..<18).contains(y)
        if mixed && !covered && (10..<50).contains(x) && (6..<18).contains(y) {
          if pixel[0] > 0 && pixel[0] < 255 && pixel[3] == 255 { filtered = true }
          continue
        }
        let expected: [UInt8] = covered ? [0,0,0,255] : [255,255,255,255]
        guard pixel == expected else { throw NSError(domain: "\(name) at \(x),\(y): \(pixel)", code: 1) }
      }
    }
    if mixed && !filtered { throw NSError(domain: "No visible effect for \(name)", code: 1) }
  }
  for (coverage, range) in [("full",10..<50), ("center80",14..<46), ("center",20..<40), ("center25",25..<35)] {
    try check(render([mask("black", coverage)]), range, coverage)
  }
  for style in ["blur", "pixelate"] {
    let layers = [mask("black", "center"), mask(style)]
    let forward = try render(layers)
    try check(forward, 20..<40, style, mixed: true)
    let reverse = try render(Array(layers.reversed()))
    guard forward == reverse else { throw NSError(domain: "Mask order changed output for \(style)", code: 1) }
  }
  print("Native mask checks passed")
}
do {
  try verify()
} catch {
  FileHandle.standardError.write(Data("\(error)\n".utf8))
  exit(1)
}
