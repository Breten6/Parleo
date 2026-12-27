import AppKit
for size in [180,192,512] {
    let bitmap = NSBitmapImageRep(bitmapDataPlanes:nil, pixelsWide:size, pixelsHigh:size,
        bitsPerSample:8, samplesPerPixel:4, hasAlpha:true, isPlanar:false,
        colorSpaceName:.deviceRGB, bytesPerRow:0, bitsPerPixel:0)!
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep:bitmap)
    let scale = CGFloat(size)/512
    NSGraphicsContext.current!.cgContext.scaleBy(x:scale,y:scale)
    NSColor(red:0.09,green:0.32,blue:0.27,alpha:1).setFill()
    NSRect(x:0,y:0,width:512,height:512).fill()
    let bubble = NSBezierPath(roundedRect:NSRect(x:88,y:122,width:336,height:284),xRadius:106,yRadius:106)
    bubble.move(to:NSPoint(x:159,y:145))
    bubble.line(to:NSPoint(x:144,y:72))
    bubble.line(to:NSPoint(x:247,y:133))
    NSColor(red:1,green:0.86,blue:0.53,alpha:1).setFill()
    bubble.fill()
    NSColor(red:0.09,green:0.32,blue:0.27,alpha:1).setFill()
    for (i,h) in [52,106,180,110,64].enumerated() {
        NSBezierPath(roundedRect:NSRect(x:153+i*45,y:264-h/2,width:26,height:h),xRadius:13,yRadius:13).fill()
    }
    try bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"web/icon-\(size).png"))
}
