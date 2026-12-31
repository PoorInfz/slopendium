// Cantoneras metálicas. Vista de frente, la caja repite el logo: cada esquina
// lleva el color de su pad.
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
