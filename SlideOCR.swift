import Foundation
import Vision
import ImageIO

let data = FileHandle.standardInput.readDataToEndOfFile()
guard let source = CGImageSourceCreateWithData(data as CFData, nil),
      let props = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
      let width = props[kCGImagePropertyPixelWidth] as? Int,
      let height = props[kCGImagePropertyPixelHeight] as? Int,
      width > 0, height > 0, width <= 12000, height <= 12000, width * height <= 32000000
else { exit(2) }
let orientation = CGImagePropertyOrientation(rawValue: props[kCGImagePropertyOrientation] as? UInt32 ?? 1) ?? .up
let handler = VNImageRequestHandler(data: data, orientation: orientation)
func recognize(_ languages: [String], region: CGRect? = nil) throws -> [VNRecognizedTextObservation] {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.recognitionLanguages = languages
    if let region = region { request.regionOfInterest = region }
    request.usesLanguageCorrection = true
    try handler.perform([request])
    return request.results ?? []
}

func containsHan(_ text: String) -> Bool {
    text.unicodeScalars.contains { (0x3400...0x9fff).contains($0.value) }
}

do {
    let french = try recognize(["fr-FR", "en-US"])
    let mixed = try recognize(["zh-Hans", "en-US"])
    var rows: [(CGRect, String)] = []
    let bounds = CGRect(x: 0, y: 0, width: 1, height: 1)
    var retries = 0
    for observation in mixed {
        guard let candidate = observation.topCandidates(1).first, containsHan(candidate.string) else { continue }
        let original = candidate.string
        var text = original
        // Recover accents in French spans of bilingual lines.
        let spans = try NSRegularExpression(pattern: "[A-Za-z][A-Za-z ’'’-]*")
        for match in spans.matches(in: original, range: NSRange(original.startIndex..., in: original)).reversed() {
            guard retries < 20, let range = Range(match.range, in: original),
                  let box = try? candidate.boundingBox(for: range)?.boundingBox else { continue }
            retries += 1
            let region = box.insetBy(dx: -0.004, dy: -0.008).intersection(bounds)
            guard let replacement = try? recognize(["fr-FR"], region: region).first?.topCandidates(1).first?.string else { continue }
            let old = String(original[range]).trimmingCharacters(in: .whitespaces)
            if replacement.folding(options: [.diacriticInsensitive,.caseInsensitive], locale:nil) == old.lowercased(),
               let index = Range(match.range, in: text) {
                text.replaceSubrange(index, with: replacement + " ")
            }
        }
        rows.append((observation.boundingBox, text))
    }
    let chinese = rows
    for observation in french {
        let box = observation.boundingBox
        if chinese.contains(where: { $0.0.contains(CGPoint(x:box.midX, y:box.midY)) }) { continue }
        if let text = observation.topCandidates(1).first?.string { rows.append((box,text)) }
    }
    let ordered = rows.sorted { $0.0.midY > $1.0.midY }
    var lines: [String] = []
    if CommandLine.arguments.contains("--chat") {
        // Vision often separates the two halves of a fill-in exercise at the blank.
        var line: [(CGRect, String)] = []
        func flush() {
            lines.append(line.sorted { $0.0.minX < $1.0.minX }.map { $0.1 }.joined(separator: " "))
            line.removeAll(keepingCapacity: true)
        }
        for (box, text) in ordered {
            if let first = line.first?.0,
               abs(first.midY - box.midY) > 0.48 * min(first.height, box.height) { flush() }
            line.append((box, text))
        }
        if !line.isEmpty { flush() }
    } else {
        lines = ordered.map { $0.1 }
    }
    FileHandle.standardOutput.write(try JSONEncoder().encode(lines))
} catch { exit(3) }
