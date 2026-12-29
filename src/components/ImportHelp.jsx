// Explains the text-file format for importing players.
export default function ImportHelp() {
  return (
    <div className="import-help">
      <strong>How to import players</strong>
      <ul>
        <li>One player per line.</li>
        <li>
          Type the <b>name</b>, then <b>M</b> or <b>F</b> (or “male” / “female”).
        </li>
        <li>A space or a comma separates the name and gender.</li>
        <li>No gender given defaults to Male.</li>
        <li>Names already on the list are skipped.</li>
      </ul>
      <div className="import-help-ex">
        <code>Michael M</code>
        <code>mae, F</code>
        <code>Mary Jane female</code>
      </div>
    </div>
  )
}
