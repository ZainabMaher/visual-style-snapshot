import { Handle, Position } from "@xyflow/react";

export function RelationshipHandles() {
  return <>{Object.entries({ t: Position.Top, r: Position.Right, b: Position.Bottom, l: Position.Left }).map(([id, position]) =>
    <Handle key={id} id={id} type="source" position={position} className="atlas-handle" />
  )}</>;
}