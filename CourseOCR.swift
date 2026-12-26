// Local batch indexing. Run only for a verified edition, never as part of a web request.
import Foundation
import PDFKit
import Vision

let args = CommandLine.arguments
guard args.count == 3, let pdf = PDFDocument(url: URL(fileURLWithPath: args[1])) else { exit(2) }
let root = URL(fileURLWithPath: args[2], isDirectory: true)
try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
for n in 1...pdf.pageCount {
    let dest = root.appendingPathComponent("\(n).txt")
    if FileManager.default.fileExists(atPath: dest.path) { continue }
    try autoreleasepool {
        guard let page = pdf.page(at: n-1) else { return }
        let thumbnail = page.thumbnail(of: NSSize(width: 1450, height: 1900), for: .mediaBox)
        guard let image = thumbnail.cgImage(forProposedRect: nil, context: nil, hints: nil) else { return }
        let request = VNRecognizeTextRequest()
        request.recognitionLanguages = ["fr-FR", "en-US"]
        request.recognitionLevel = .accurate
        try VNImageRequestHandler(cgImage: image).perform([request])
        let lines = (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }
        try lines.joined(separator: "\n").write(to: dest, atomically: true, encoding: .utf8)
    }
}
