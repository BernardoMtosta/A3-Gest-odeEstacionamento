import type { KeyboardEvent } from "react";
import type { Vaga } from "../../types/estacionamento";

interface ParkingMapProps {
  grade: Vaga[][];
  selectedSpotId: string | null;
  onSelectSpot: (spot: Vaga) => void;
}

interface Point {
  x: number;
  y: number;
}

interface PositionedSpot {
  spot: Vaga;
  centerX: number;
  centerY: number;
  width: number;
}

const statusLabels = {
  LIVRE: "Livre",
  OCUPADA: "Ocupada",
  MANUTENCAO: "Em manutenção",
};

const statusColors = {
  LIVRE: "#22c55e",
  OCUPADA: "#ef4444",
  MANUTENCAO: "#facc15",
};

const carColors = ["#54c8d2", "#68bd56", "#e75b56", "#e5ba48"];

function project(x: number, y: number): Point {
  return { x: 460 + (x - y) * 0.4, y: 40 + (x + y) * 0.2 };
}

function polygonPoints(points: Point[]): string {
  return points.map(({ x, y }) => `${x},${y}`).join(" ");
}

function projectedPolygon(points: Point[]): string {
  return polygonPoints(points.map(({ x, y }) => project(x, y)));
}

function handleSpotKeyDown(
  event: KeyboardEvent<SVGGElement>,
  spot: Vaga,
  onSelectSpot: (spot: Vaga) => void,
) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    onSelectSpot(spot);
  }
}

function ParkingBooth({ x, y }: Point) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <polygon points="-30,0 0,-16 30,0 0,16" fill="#d8bd56" />
      <polygon points="-25,-10 0,3 0,34 -25,21" fill="#aeb6b4" />
      <polygon points="0,3 25,-10 25,21 0,34" fill="#87918f" />
      <polygon points="-25,-10 0,-23 25,-10 0,3" fill="#f4f0dc" />
      <polygon points="-20,-8 0,2 0,18 -20,8" fill="#7ecbd0" />
      <polygon points="4,2 20,-7 20,9 4,18" fill="#a0e2df" />
      <rect fill="#53605e" height="4" rx="1" width="13" x="-7" y="-19" />
    </g>
  );
}

function ParkingMap({
  grade,
  selectedSpotId,
  onSelectSpot,
}: ParkingMapProps) {
  const spotsPerRow = Math.max(0, ...grade.map((row) => row.length));
  const positionedRows = grade.map((row, rowIndex) => {
    const rowY = 180 + ((rowIndex + 0.5) * 640) / grade.length;
    const cellWidth = 780 / Math.max(row.length, 1);
    const slotWidth = Math.min(165, cellWidth - 8);

    return {
      label: row[0]?.fila ?? String.fromCharCode(65 + rowIndex),
      rowY,
      spots: row.map((spot, spotIndex): PositionedSpot => ({
        spot,
        centerX: 110 + (spotIndex + 0.5) * cellWidth,
        centerY: rowY,
        width: slotWidth,
      })),
    };
  });
  const aisles = positionedRows.slice(0, -1).map((row, index) => ({
    startY: row.rowY,
    endY: positionedRows[index + 1].rowY,
    centerY: (row.rowY + positionedRows[index + 1].rowY) / 2,
  }));
  const perimeterCorners = [
    project(0, 0),
    project(1000, 0),
    project(1000, 1000),
    project(0, 1000),
  ];
  const leftBooth = project(220, 900);
  const rightBooth = project(780, 900);

  return (
    <article
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      id="mapa-vagas"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Mapa 3D de vagas
          </h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Selecione uma vaga para ver os detalhes e o status
          </p>
        </div>
        <span className="text-[11px] font-medium text-slate-500">
          {grade.length} filas · {spotsPerRow} vagas
        </span>
      </div>

      {grade.length > 0 ? (
        <div
          aria-label="Maquete isométrica do estacionamento"
          className="parking-isometric-viewport mt-4"
          role="group"
        >
          <svg
            aria-label="Mapa isométrico de vagas; selecione uma vaga para consultar seu status"
            className="parking-isometric-map"
            role="group"
            viewBox="0 0 920 540"
          >
            <title>Mapa isométrico interativo do estacionamento</title>
            <defs>
              <filter height="160%" id="parking-shadow" width="160%" x="-30%" y="-30%">
                <feGaussianBlur stdDeviation="8" />
              </filter>
              <filter height="220%" id="parking-led-glow" width="220%" x="-60%" y="-60%">
                <feGaussianBlur stdDeviation="3" />
              </filter>
            </defs>

            <polygon
              fill="#aeb5ba"
              filter="url(#parking-shadow)"
              points={polygonPoints(
                perimeterCorners.map(({ x, y }) => ({ x: x + 8, y: y + 23 })),
              )}
            />
            <polygon
              fill="#b9ac80"
              points={polygonPoints([
                perimeterCorners[3],
                perimeterCorners[2],
                { x: perimeterCorners[2].x, y: perimeterCorners[2].y + 22 },
                { x: perimeterCorners[3].x, y: perimeterCorners[3].y + 22 },
              ])}
            />
            <polygon
              fill="#9f946f"
              points={polygonPoints([
                perimeterCorners[2],
                perimeterCorners[1],
                { x: perimeterCorners[1].x, y: perimeterCorners[1].y + 22 },
                { x: perimeterCorners[2].x, y: perimeterCorners[2].y + 22 },
              ])}
            />
            <polygon
              fill="#d5c99e"
              points={polygonPoints(perimeterCorners)}
            />
            <polygon
              fill="#686a69"
              points={projectedPolygon([
                { x: 38, y: 38 },
                { x: 962, y: 38 },
                { x: 962, y: 962 },
                { x: 38, y: 962 },
              ])}
            />
            <polygon
              fill="none"
              points={projectedPolygon([
                { x: 66, y: 66 },
                { x: 934, y: 66 },
                { x: 934, y: 934 },
                { x: 66, y: 934 },
              ])}
              stroke="#f2d94d"
              strokeWidth="7"
            />
            <polygon
              fill="none"
              points={projectedPolygon([
                { x: 84, y: 84 },
                { x: 916, y: 84 },
                { x: 916, y: 916 },
                { x: 84, y: 916 },
              ])}
              stroke="#fff4b0"
              strokeWidth="2"
            />

            <g aria-hidden="true">
              <path
                d={aisles
                  .map(({ centerY }) => {
                    const start = project(90, centerY);
                    const end = project(910, centerY);
                    return `M ${start.x} ${start.y} L ${end.x} ${end.y}`;
                  })
                  .join(" ")}
                fill="none"
                stroke="#f6f5ee"
                strokeDasharray="22 28"
                strokeWidth="4"
              />
              {positionedRows.map((row) => (
                <g key={row.label}>
                  {row.spots.map(({ centerX, centerY, width }) => (
                    <polygon
                      fill="rgb(255 255 255 / 5%)"
                      key={`${centerX}-${centerY}`}
                      points={polygonPoints([
                        project(centerX - width / 2, centerY - 66),
                        project(centerX + width / 2, centerY - 66),
                        project(centerX + width / 2, centerY + 66),
                        project(centerX - width / 2, centerY + 66),
                      ])}
                      stroke="#f4f4ee"
                      strokeWidth="3"
                    />
                  ))}
                </g>
              ))}
            </g>

            <g transform="matrix(0.4 0.2 -0.4 0.2 460 40)">
              {positionedRows.flatMap((row) =>
                row.spots.map(({ spot, centerX, centerY, width }) => {
                  const color =
                    carColors[
                      (spot.numero + row.label.charCodeAt(0)) % carColors.length
                    ];

                  return (
                    <g
                      aria-label={`${spot.fila} - ${spot.id}, ${statusLabels[spot.status]}${spot.veiculo ? `, placa ${spot.veiculo.placa}` : ""}`}
                      aria-pressed={selectedSpotId === spot.id}
                      className={`parking-isometric-spot ${
                        selectedSpotId === spot.id
                          ? "parking-isometric-spot--selected"
                          : ""
                      }`}
                      key={spot.id}
                      onClick={() => onSelectSpot(spot)}
                      onKeyDown={(event) =>
                        handleSpotKeyDown(event, spot, onSelectSpot)
                      }
                      role="button"
                      tabIndex={0}
                    >
                      <title>
                        {`${spot.fila} - ${spot.id}: ${statusLabels[spot.status]}${spot.veiculo ? ` — ${spot.veiculo.placa}` : ""}`}
                      </title>
                      <rect
                        className="parking-isometric-bay"
                        height="132"
                        rx="2"
                        width={width}
                        x={centerX - width / 2}
                        y={centerY - 66}
                      />
                      {spot.veiculo && (
                        <g aria-hidden="true">
                          <rect
                            fill="#303941"
                            height="86"
                            rx="16"
                            width="50"
                            x={centerX - 25}
                            y={centerY - 43}
                          />
                          <rect
                            fill={color}
                            height="82"
                            rx="15"
                            width="46"
                            x={centerX - 23}
                            y={centerY - 45}
                          />
                          <rect
                            fill="#b9e8e7"
                            height="28"
                            rx="8"
                            width="34"
                            x={centerX - 17}
                            y={centerY - 32}
                          />
                          <rect
                            fill="#708b8d"
                            height="22"
                            rx="6"
                            width="34"
                            x={centerX - 17}
                            y={centerY + 2}
                          />
                          <rect
                            fill="#f6f5de"
                            height="9"
                            rx="3"
                            width="5"
                            x={centerX - 17}
                            y={centerY - 42}
                          />
                          <rect
                            fill="#f6f5de"
                            height="9"
                            rx="3"
                            width="5"
                            x={centerX + 12}
                            y={centerY - 42}
                          />
                        </g>
                      )}
                    </g>
                  );
                }),
              )}
            </g>

            {positionedRows.flatMap((row) =>
              row.spots.map(({ spot, centerX, centerY }) => {
                const sign = project(centerX, centerY + 78);
                const led = project(centerX + 34, centerY - 44);

                return (
                  <g
                    aria-hidden="true"
                    className="parking-isometric-decoration"
                    key={`${spot.id}-details`}
                  >
                    <rect
                      fill="#3e4647"
                      height="17"
                      rx="3"
                      width="35"
                      x={sign.x - 17.5}
                      y={sign.y - 8.5}
                    />
                    <text
                      fill="white"
                      fontSize="10"
                      fontWeight="700"
                      textAnchor="middle"
                      x={sign.x}
                      y={sign.y + 3.5}
                    >
                      {`${spot.fila} - ${spot.id}`}
                    </text>
                    <circle
                      cx={led.x}
                      cy={led.y}
                      fill={statusColors[spot.status]}
                      filter="url(#parking-led-glow)"
                      opacity="0.85"
                      r="8"
                    />
                    <circle
                      cx={led.x}
                      cy={led.y}
                      fill={statusColors[spot.status]}
                      r="4.5"
                      stroke="#fff"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              }),
            )}

            {[
              project(90, 500),
              project(500, 90),
              project(910, 500),
              project(500, 910),
            ].map(({ x, y }) => (
              <g aria-hidden="true" key={`${x}-${y}`}>
                <ellipse cx={x} cy={y + 3} fill="#414744" rx="8" ry="3" />
                <path d={`M ${x} ${y} v-28`} stroke="#dde1dc" strokeWidth="4" />
                <path d={`M ${x - 3} ${y - 24} h6`} stroke="#e5e3d6" strokeWidth="5" />
                <circle cx={x} cy={y - 30} fill="#d8e6e5" r="3" />
              </g>
            ))}

            <ParkingBooth x={leftBooth.x} y={leftBooth.y} />
            <ParkingBooth x={rightBooth.x} y={rightBooth.y} />

            <g aria-hidden="true">
              <path
                d={`M ${leftBooth.x + 26} ${leftBooth.y + 22} l42 21`}
                stroke="#f8f6e8"
                strokeWidth="5"
              />
              <path
                d={`M ${leftBooth.x + 26} ${leftBooth.y + 22} l42 21`}
                stroke="#e84d42"
                strokeDasharray="8 8"
                strokeWidth="5"
              />
              <path
                d={`M ${rightBooth.x - 26} ${rightBooth.y + 22} l-42 21`}
                stroke="#f8f6e8"
                strokeWidth="5"
              />
              <path
                d={`M ${rightBooth.x - 26} ${rightBooth.y + 22} l-42 21`}
                stroke="#e84d42"
                strokeDasharray="8 8"
                strokeWidth="5"
              />
              <text
                fill="#fff"
                fontSize="12"
                fontWeight="800"
                textAnchor="middle"
                x={project(500, 990).x}
                y={project(500, 990).y}
              >
                ENTRADA
              </text>
            </g>
          </svg>
        </div>
      ) : (
        <p className="mt-6 text-sm text-slate-500">
          A API não retornou vagas para exibir.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-slate-100 pt-3">
        {(
          [
            ["#22c55e", "Livre"],
            ["#ef4444", "Ocupada"],
            ["#facc15", "Manutenção"],
          ] as const
        ).map(([color, label]) => (
          <span
            className="inline-flex items-center gap-1.5 text-[10px] text-slate-500"
            key={label}
          >
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: color }}
            />
            {label}
          </span>
        ))}
      </div>
    </article>
  );
}

export default ParkingMap;
