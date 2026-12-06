export function FrameTrim({ code }: { code?: string }) {
  return (
    <span className="frame-trim" aria-hidden="true">
      <i className="frame-corners" />
      {code && <span className="frame-code">{code}</span>}
    </span>
  )
}
