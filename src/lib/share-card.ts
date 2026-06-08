export type ShareCardPlayer = {
  label: string;
  name: string;
  rating: number;
  club: string;
};

export type ShareCardData = {
  grade: string;
  score: number;
  verdict: string;
  players: ShareCardPlayer[];
};

const WIDTH = 1200;
const HEIGHT = 630;

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncate(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

export function renderShareCard(data: ShareCardData): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  bg.addColorStop(0, "#022c22");
  bg.addColorStop(0.45, "#09090b");
  bg.addColorStop(1, "#09090b");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = "rgba(16, 185, 129, 0.25)";
  ctx.lineWidth = 2;
  roundRect(ctx, 32, 32, WIDTH - 64, HEIGHT - 64, 24);
  ctx.stroke();

  ctx.fillStyle = "#fbbf24";
  ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("TRANSFER DEAL OR NO DEAL", 72, 96);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 160px system-ui, -apple-system, sans-serif";
  ctx.fillText(data.grade, 72, 250);

  ctx.fillStyle = "#fbbf24";
  ctx.font = "bold 52px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${data.score} OVR`, 72, 310);

  ctx.fillStyle = "#a1a1aa";
  ctx.font = "24px system-ui, -apple-system, sans-serif";
  const verdict = truncate(ctx, data.verdict, WIDTH - 520);
  ctx.fillText(verdict, 72, 352);

  const panelX = 520;
  const panelY = 88;
  const panelW = WIDTH - panelX - 72;
  const panelH = HEIGHT - panelY - 88;

  ctx.fillStyle = "rgba(24, 24, 27, 0.85)";
  roundRect(ctx, panelX, panelY, panelW, panelH, 16);
  ctx.fill();

  const squadHeaderH = 44;
  const listTop = panelY + squadHeaderH;
  const listHeight = panelH - squadHeaderH - 12;
  const rowH = listHeight / Math.max(data.players.length, 1);
  const textMaxW = panelW - 130;

  ctx.fillStyle = "#71717a";
  ctx.font = "bold 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("MY SQUAD", panelX + 28, panelY + 30);

  data.players.forEach((player, i) => {
    const cardY = listTop + i * rowH;
    const cardH = Math.max(76, rowH - 6);
    const padX = panelX + 36;
    const ratingX = panelX + panelW - 48;

    ctx.fillStyle = "rgba(39, 39, 42, 0.9)";
    roundRect(ctx, panelX + 20, cardY, panelW - 40, cardH, 10);
    ctx.fill();

    ctx.fillStyle = "#71717a";
    ctx.font = "600 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(player.label.toUpperCase(), padX, cardY + 20);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
    ctx.fillText(truncate(ctx, player.name, textMaxW), padX, cardY + 44);

    ctx.fillStyle = "#a1a1aa";
    ctx.font = "15px system-ui, -apple-system, sans-serif";
    ctx.fillText(truncate(ctx, player.club, textMaxW), padX, cardY + 66);

    ctx.fillStyle = "#fbbf24";
    ctx.font = "900 26px ui-monospace, monospace";
    const rating = String(player.rating);
    const ratingW = ctx.measureText(rating).width;
    ctx.fillText(rating, ratingX - ratingW, cardY + 48);
  });

  ctx.fillStyle = "#52525b";
  ctx.font = "18px system-ui, -apple-system, sans-serif";
  ctx.fillText("⚽ Build your squad · Beat the Banker", 72, HEIGHT - 52);

  return canvas;
}

export async function shareCardToBlob(data: ShareCardData): Promise<Blob> {
  const canvas = renderShareCard(data);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))),
      "image/png",
    );
  });
}
