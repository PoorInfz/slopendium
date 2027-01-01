// Metal corner caps. Seen from the front, the box repeats the logo: each corner has the
// colour of its pad.
export function Corners() {
  return (
    <>
      <span className="corner corner-tl metal-play" />
      <span className="corner corner-tr metal-rec" />
      <span className="corner corner-bl metal-empty" />
      <span className="corner corner-br metal-plus" />
    </>
  );
}
