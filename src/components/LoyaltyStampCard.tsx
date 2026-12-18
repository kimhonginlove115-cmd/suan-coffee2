import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Palette,
  QrCode,
  Send,
  UserCheck,
} from 'lucide-react';
import type { AppLang, Member, ShopSettings } from '../types';
import {
  CAFE_ASSETS,
  fetchWithTimeout,
  handleImgFallback,
  resolveAssetUrl,
  safeGet,
  safeSet,
} from '../utils/cafeUtils';
import {
  CARD_TEMPLATES,
  ILLUSTRATED_TEMPLATES,
  MINIMAL_TEMPLATES,
  resolveCardTemplate,
  type CardTemplateId,
} from '../utils/cardTemplates';

export function buildMemberStampQrPayload(memberId: string | number): string {
  const cleanId = String(memberId || '').trim();
  if (!cleanId) return '';
  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin.replace(/\/+$/, '')
      : '';
  return origin
    ? `${origin}/?admin=1&stampMember=${encodeURIComponent(cleanId)}`
    : `SUAN_MEMBER:${cleanId}`;
}

interface LoyaltyStampCardProps {
  lang: AppLang;
  member: Member | null;
  shopSettings: ShopSettings;
  botUsername?: string;
  authToken?: string | null;
  compact?: boolean;
  onOrderNow?: () => void;
  onOpenAuth?: () => void;
  onUpdateCardStyle?: (prefs: { cardTemplateId: string; cardCharacterId?: string }) => void;
  onToast?: (msg: string) => void;
}

const LOCAL_TPL_KEY = 'suan_card_template_v1';

const TEMPLATE_TAILWIND: Record<
  CardTemplateId,
  {
    outerFrame: string;
    cardBg: string;
    panelSurface: string;
    innerFrame: string;
    brandText: string;
    mutedText: string;
    scoreText: string;
    trayBox: string;
    stampedCircle: string;
    rewardCircleOpen: string;
    openCircle: string;
    progressTrack: string;
    progressFill: string;
    verifiedIcon: string;
  }
> = {
  // ── 5 Illustrated Horizontal Templates ──
  merry_christmas: {
    outerFrame: 'border-2 border-[#B9131C]/80 bg-[#FCF4E6]',
    cardBg: 'bg-[#FCF4E6] text-[#241917]',
    panelSurface: 'bg-[#FCF4E6]/97 backdrop-blur-sm border border-[#B9131C]/25 shadow-sm',
    innerFrame: 'border-[#B9131C]/20',
    brandText: 'text-[#241917]',
    mutedText: 'text-[#6E4F44]',
    scoreText: 'text-[#B9131C]',
    trayBox: 'bg-white/95 border border-[#B9131C]/20',
    stampedCircle: 'bg-[#1B6B3A] text-white border-[#14532D] shadow-xs',
    rewardCircleOpen: 'bg-[#B9131C]/10 border-[#B9131C]/50 text-[#B9131C]',
    openCircle: 'bg-[#FAF0E1] border-[#B9131C]/30 text-[#7D322E]',
    progressTrack: 'bg-[#B9131C]/15',
    progressFill: 'bg-gradient-to-r from-[#B9131C] to-[#1B6B3A]',
    verifiedIcon: 'text-[#1B6B3A]',
  },
  winter_snowmen: {
    outerFrame: 'border-2 border-[#E7B94B]/75 bg-[#162916]',
    cardBg: 'bg-[#162916] text-white',
    panelSurface: 'bg-[#162916]/95 backdrop-blur-sm border border-[#E7B94B]/40 shadow-sm',
    innerFrame: 'border-[#E7B94B]/25',
    brandText: 'text-white',
    mutedText: 'text-[#DCEAD9]',
    scoreText: 'text-[#FFE28A]',
    trayBox: 'bg-white/[0.08] border border-[#E7B94B]/30',
    stampedCircle: 'bg-[#E7B94B] text-[#162916] border-[#FFF2BE] shadow-xs',
    rewardCircleOpen: 'bg-[#C8232C]/55 border-[#E7B94B]/75 text-[#FFE28A]',
    openCircle: 'bg-white/12 border-white/30 text-white',
    progressTrack: 'bg-white/20',
    progressFill: 'bg-gradient-to-r from-[#E7B94B] to-[#FFF2BE]',
    verifiedIcon: 'text-[#FFE28A]',
  },
  capybara_thankyou: {
    outerFrame: 'border-2 border-[#6E4735]/75 bg-[#FAF8F6]',
    cardBg: 'bg-[#FAF8F6] text-[#3E261B]',
    panelSurface: 'bg-[#FAF8F6]/97 backdrop-blur-sm border border-[#6E4735]/25 shadow-sm',
    innerFrame: 'border-[#6E4735]/20',
    brandText: 'text-[#3E261B]',
    mutedText: 'text-[#735648]',
    scoreText: 'text-[#5E3A2A]',
    trayBox: 'bg-white border-2 border-dotted border-[#6E4735]/40',
    stampedCircle: 'bg-[#D98A82] text-white border-[#C47169] shadow-xs',
    rewardCircleOpen: 'bg-[#5E3A2A]/10 border-[#5E3A2A]/50 text-[#5E3A2A]',
    openCircle: 'bg-[#F4EDE9] border-[#6E4735]/30 text-[#5E3A2A]',
    progressTrack: 'bg-[#6E4735]/15',
    progressFill: 'bg-[#D98A82]',
    verifiedIcon: 'text-[#1B6B3A]',
  },
  bunny_floral: {
    outerFrame: 'border-2 border-[#F4A98E]/85 bg-white',
    cardBg: 'bg-white text-[#262322]',
    panelSurface: 'bg-white/97 backdrop-blur-sm border border-[#F4A98E]/45 shadow-sm',
    innerFrame: 'border-[#F4A98E]/25',
    brandText: 'text-[#262322]',
    mutedText: 'text-[#6E5D57]',
    scoreText: 'text-[#D66A4B]',
    trayBox: 'bg-[#FFF8F5] border border-[#F4A98E]/50',
    stampedCircle: 'bg-[#F09478] text-white border-[#E07A5B] shadow-xs',
    rewardCircleOpen: 'bg-[#E07353]/12 border-[#E07353]/55 text-[#D66A4B]',
    openCircle: 'bg-white border-[#F4A98E]/50 text-[#7D4E42]',
    progressTrack: 'bg-[#F4A98E]/20',
    progressFill: 'bg-[#F09478]',
    verifiedIcon: 'text-[#1B6B3A]',
  },
  cookie_bunny: {
    outerFrame: 'border-2 border-[#7D5645]/75 bg-[#ECD7C1]',
    cardBg: 'bg-[#ECD7C1] text-[#3D261C]',
    panelSurface: 'bg-[#F4E6D7]/97 backdrop-blur-sm border border-[#7D5645]/30 shadow-sm',
    innerFrame: 'border-[#7D5645]/22',
    brandText: 'text-[#3D261C]',
    mutedText: 'text-[#6E4F41]',
    scoreText: 'text-[#3D261C]',
    trayBox: 'bg-white/92 border border-[#7D5645]/25',
    stampedCircle: 'bg-[#6D4B3E] text-white border-[#52362B] shadow-xs',
    rewardCircleOpen: 'bg-[#A66A4C]/16 border-[#7D5645]/55 text-[#6D4B3E]',
    openCircle: 'bg-[#F7EDE2] border-[#7D5645]/35 text-[#5D3E31]',
    progressTrack: 'bg-[#7D5645]/18',
    progressFill: 'bg-[#6D4B3E]',
    verifiedIcon: 'text-[#1B6B3A]',
  },

  // ── 5 Simple Minimalist Horizontal Templates ──
  minimal_emerald: {
    outerFrame: 'border-2 border-[#E6D1A2]/60 bg-[#0D4A3E]',
    cardBg: 'bg-gradient-to-br from-[#0F5345] to-[#08352C] text-white',
    panelSurface: '',
    innerFrame: 'border-[#E6D1A2]/25',
    brandText: 'text-white',
    mutedText: 'text-[#CDE0D8]',
    scoreText: 'text-[#E6D1A2]',
    trayBox: 'bg-white/[0.08] border border-[#E6D1A2]/25',
    stampedCircle: 'bg-[#E6D1A2] text-[#0D4A3E] border-[#F7EAD0] shadow-xs',
    rewardCircleOpen: 'bg-[#C8A357]/25 border-[#E6D1A2]/65 text-[#F7EAD0]',
    openCircle: 'bg-white/10 border-[#E6D1A2]/30 text-[#F5EFE2]',
    progressTrack: 'bg-white/15',
    progressFill: 'bg-[#E6D1A2]',
    verifiedIcon: 'text-[#E6D1A2]',
  },
  minimal_oat: {
    outerFrame: 'border-2 border-[#C5B39B] bg-[#F6F1E8]',
    cardBg: 'bg-gradient-to-br from-[#FAF6EE] to-[#EFE7DA] text-[#2B2118]',
    panelSurface: '',
    innerFrame: 'border-[#8B6F56]/20',
    brandText: 'text-[#2B2118]',
    mutedText: 'text-[#786554]',
    scoreText: 'text-[#B85D3B]',
    trayBox: 'bg-white/95 border border-[#8B6F56]/20',
    stampedCircle: 'bg-[#2B2118] text-[#FAF6EE] border-[#1A130D] shadow-xs',
    rewardCircleOpen: 'bg-[#B85D3B]/10 border-[#B85D3B]/50 text-[#B85D3B]',
    openCircle: 'bg-[#F7F2EA] border-[#8B6F56]/28 text-[#5E4B3C]',
    progressTrack: 'bg-[#2B2118]/10',
    progressFill: 'bg-[#B85D3B]',
    verifiedIcon: 'text-[#0D4A3E]',
  },
  minimal_espresso: {
    outerFrame: 'border-2 border-[#A88962]/70 bg-[#1C1917]',
    cardBg: 'bg-gradient-to-br from-[#26221F] to-[#141210] text-[#FAF7F2]',
    panelSurface: '',
    innerFrame: 'border-[#D6B88D]/20',
    brandText: 'text-[#FAF7F2]',
    mutedText: 'text-[#C9BEB0]',
    scoreText: 'text-[#D6B88D]',
    trayBox: 'bg-white/[0.06] border border-[#D6B88D]/25',
    stampedCircle: 'bg-[#D6B88D] text-[#1C1917] border-[#EFE0C7] shadow-xs',
    rewardCircleOpen: 'bg-[#B85D3B]/30 border-[#D6B88D]/65 text-[#EFE0C7]',
    openCircle: 'bg-white/[0.07] border-[#D6B88D]/30 text-[#E9DFD1]',
    progressTrack: 'bg-white/15',
    progressFill: 'bg-[#D6B88D]',
    verifiedIcon: 'text-[#D6B88D]',
  },
  minimal_sage: {
    outerFrame: 'border-2 border-[#5B806B]/65 bg-[#E7EFE9]',
    cardBg: 'bg-gradient-to-br from-[#EEF4EF] to-[#DCE7DF] text-[#173329]',
    panelSurface: '',
    innerFrame: 'border-[#2E6B52]/18',
    brandText: 'text-[#173329]',
    mutedText: 'text-[#4C6B5E]',
    scoreText: 'text-[#2E6B52]',
    trayBox: 'bg-white/85 border border-[#2E6B52]/20',
    stampedCircle: 'bg-[#2E6B52] text-white border-[#1E4D39] shadow-xs',
    rewardCircleOpen: 'bg-[#173329]/10 border-[#173329]/45 text-[#173329]',
    openCircle: 'bg-[#F3F8F4] border-[#2E6B52]/25 text-[#285241]',
    progressTrack: 'bg-[#173329]/12',
    progressFill: 'bg-[#2E6B52]',
    verifiedIcon: 'text-[#2E6B52]',
  },
  minimal_terracotta: {
    outerFrame: 'border-2 border-[#9E4B32]/65 bg-[#EFE3D8]',
    cardBg: 'bg-gradient-to-br from-[#F4EBE2] to-[#E8D8C9] text-[#3B2318]',
    panelSurface: '',
    innerFrame: 'border-[#9E4B32]/18',
    brandText: 'text-[#3B2318]',
    mutedText: 'text-[#785343]',
    scoreText: 'text-[#9E4B32]',
    trayBox: 'bg-white/86 border border-[#9E4B32]/22',
    stampedCircle: 'bg-[#9E4B32] text-white border-[#7D3823] shadow-xs',
    rewardCircleOpen: 'bg-[#5C2C1D]/10 border-[#5C2C1D]/45 text-[#5C2C1D]',
    openCircle: 'bg-[#F9F3ED] border-[#9E4B32]/28 text-[#6F3C2B]',
    progressTrack: 'bg-[#3B2318]/12',
    progressFill: 'bg-[#9E4B32]',
    verifiedIcon: 'text-[#0D4A3E]',
  },
};

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawVectorCheck(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  strokeColor: string
) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.42, cy + size * 0.04);
  ctx.lineTo(cx - size * 0.1, cy + size * 0.36);
  ctx.lineTo(cx + size * 0.44, cy - size * 0.32);
  ctx.stroke();
  ctx.restore();
}

function loadImageSafe(src?: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

export async function downloadLoyaltyStampCardPng({
  member,
  shopSettings,
  isEn,
  templateId,
}: {
  member: Member;
  shopSettings: ShopSettings;
  isEn: boolean;
  templateId?: string;
}): Promise<boolean> {
  try {
    const theme = resolveCardTemplate(
      templateId || member.cardTemplateId || shopSettings.cardTemplateId || 'merry_christmas'
    );
    const isIll = theme.kind === 'illustrated' && Boolean(theme.imageUrl);
    const W = 1080;
    const CARD_H = 560;
    const STRIP_H = 144;
    const H = CARD_H + STRIP_H; // Sleek horizontal card + clean QR verification strip below
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    const reqPts = Math.max(1, Number(shopSettings.loyaltyRewardPoints) || 10);
    const rewardUsd = Math.max(0.25, Number(shopSettings.loyaltyRewardAmountUsd) || 2.5);
    const pts = Math.max(0, Math.round(Number(member.points) || 0));
    const readyCards = Math.floor(pts / reqPts);
    const visualSlots = reqPts <= 15 ? reqPts : 10;
    const filledOnCard =
      readyCards > 0 ? visualSlots : Math.min(visualSlots, pts % reqPts);

    const brand = (shopSettings.brandTitle || 'SUAN COFFEE').trim();

    ctx.save();
    drawRoundedRectPath(ctx, 0, 0, W, H, 32);
    ctx.clip();

    // Card Background (Top 560px landscape artwork/cardstock)
    ctx.fillStyle = theme.bodyBg;
    ctx.fillRect(0, 0, W, CARD_H);

    if (isIll && theme.imageUrl) {
      const tplImg = await loadImageSafe(theme.imageUrl);
      if (tplImg && tplImg.naturalWidth > 0 && tplImg.naturalHeight > 0) {
        const scale = Math.max(W / tplImg.naturalWidth, CARD_H / tplImg.naturalHeight);
        const drawW = tplImg.naturalWidth * scale;
        const drawH = tplImg.naturalHeight * scale;
        const dx = (W - drawW) / 2;
        const dy = (CARD_H - drawH) / 2;
        ctx.drawImage(tplImg, dx, dy, drawW, drawH);
      }
    } else if (theme.canvasBgGradient) {
      const grad = ctx.createLinearGradient(0, 0, W, CARD_H);
      grad.addColorStop(0, theme.canvasBgGradient[0]);
      grad.addColorStop(1, theme.canvasBgGradient[1]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, CARD_H);

      drawRoundedRectPath(ctx, 18, 18, W - 36, CARD_H - 36, 22);
      ctx.strokeStyle = theme.innerFrameColor || theme.trayBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Compact panel geometry hugging stamps cleanly without stretching
    const illPanelH = 368;
    const illPanelW = 556;
    const illCenterW = 590;
    const panel =
      !isIll
        ? { x: 46, y: 34, w: W - 92, h: CARD_H - 68 }
        : theme.panelAlign === 'left'
          ? { x: 28, y: Math.round((CARD_H - illPanelH) / 2), w: illPanelW, h: illPanelH }
          : theme.panelAlign === 'center'
            ? { x: Math.round((W - illCenterW) / 2), y: CARD_H - illPanelH - 22, w: illCenterW, h: illPanelH }
            : { x: W - illPanelW - 28, y: Math.round((CARD_H - illPanelH) / 2), w: illPanelW, h: illPanelH };

    if (isIll) {
      drawRoundedRectPath(ctx, panel.x, panel.y, panel.w, panel.h, 24);
      ctx.fillStyle = theme.isDarkSurface
        ? 'rgba(22, 41, 22, 0.95)'
        : `${theme.bodyBg}F7`;
      ctx.fill();
      ctx.strokeStyle = theme.trayBorder;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const padX = isIll ? 26 : 12;
    const padY = isIll ? 22 : 10;
    const innerX = panel.x + padX;
    const innerW = panel.w - padX * 2;
    const topY = panel.y + padY;

    // Header Row (Logo + Brand + Member on left, Score on right)
    const logoUrl = resolveAssetUrl(shopSettings.logoImg, CAFE_ASSETS.logoEmblem);
    const logoImg =
      (await loadImageSafe(logoUrl)) || (await loadImageSafe(CAFE_ASSETS.logoEmblem));

    const logoSize = isIll ? 44 : 54;
    ctx.save();
    drawRoundedRectPath(ctx, innerX, topY, logoSize, logoSize, 12);
    ctx.clip();
    if (logoImg) {
      ctx.drawImage(logoImg, innerX, topY, logoSize, logoSize);
    } else {
      ctx.fillStyle = theme.accentBg;
      ctx.fillRect(innerX, topY, logoSize, logoSize);
    }
    ctx.restore();
    drawRoundedRectPath(ctx, innerX, topY, logoSize, logoSize, 12);
    ctx.strokeStyle = theme.borderColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = theme.textPrimary;
    ctx.font = `700 ${isIll ? 20 : 26}px "Plus Jakarta Sans", "Kantumruy Pro", sans-serif`;
    ctx.fillText(brand, innerX + logoSize + 12, topY + (isIll ? 19 : 24));

    const memberLine = `${member.name || (isEn ? 'Member' : 'សមាជិក')} · #${String(member.id)}`;
    ctx.fillStyle = theme.textMuted;
    ctx.font = `600 ${isIll ? 14 : 16}px "Kantumruy Pro", "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(memberLine, innerX + logoSize + 12, topY + (isIll ? 40 : 48));

    ctx.textAlign = 'right';
    ctx.fillStyle = theme.textPrimary;
    ctx.font = `700 ${isIll ? 28 : 36}px "JetBrains Mono", monospace`;
    ctx.fillText(`${pts}/${reqPts}`, innerX + innerW, topY + (isIll ? 32 : 38));
    ctx.textAlign = 'left';

    // Stamp Matrix Tray
    const gridBoxY = topY + logoSize + (isIll ? 14 : 22);
    const bottomFooterH = isIll ? 46 : 52;
    const gridBoxH = panel.y + panel.h - padY - bottomFooterH - gridBoxY;
    drawRoundedRectPath(ctx, innerX, gridBoxY, innerW, gridBoxH, 18);
    ctx.fillStyle = theme.trayBg;
    ctx.fill();
    ctx.save();
    if (theme.dottedTray) ctx.setLineDash([5, 5]);
    ctx.strokeStyle = theme.trayBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    const cols = visualSlots <= 5 ? visualSlots : 5;
    const rows = Math.ceil(visualSlots / cols);
    const cellW = (innerW - 24) / cols;
    const cellH = (gridBoxH - 20) / rows;
    const radius = Math.min(isIll ? 28 : 38, Math.min(cellW, cellH) * 0.36);

    for (let i = 0; i < visualSlots; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = innerX + 12 + cellW * col + cellW / 2;
      const cy = gridBoxY + 10 + cellH * row + cellH / 2;
      const isStamped = i < filledOnCard;
      const isRewardSlot = i === visualSlots - 1;
      const slotNum = String(i + 1).padStart(2, '0');

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      if (isStamped) {
        ctx.fillStyle = isRewardSlot ? theme.rewardBg : theme.accentBg;
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isRewardSlot ? theme.rewardText : theme.accentText;
        ctx.font = `700 ${isIll ? 16 : 20}px "JetBrains Mono", monospace`;
        ctx.fillText(slotNum, cx, cy + 1);

        // Mini corner verified check badge so both number & stamped status are visible
        const bx = cx + radius * 0.68;
        const by = cy - radius * 0.68;
        const br = isIll ? 9 : 11;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = isRewardSlot ? theme.rewardBg : theme.accentBg;
        ctx.lineWidth = 2;
        ctx.stroke();
        drawVectorCheck(ctx, bx, by, br * 0.95, isRewardSlot ? theme.rewardBg : theme.accentBg);
      } else {
        ctx.fillStyle = theme.openSlotBg;
        ctx.fill();
        ctx.strokeStyle = isRewardSlot ? theme.rewardBg : theme.openSlotBorder;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isRewardSlot ? theme.rewardBg : theme.openSlotText;
        ctx.font = `700 ${isIll ? 15 : 19}px "JetBrains Mono", monospace`;
        ctx.fillText(slotNum, cx, cy + 1);
      }
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Compact Progress Footer
    const barY = gridBoxY + gridBoxH + 14;
    const barH = 8;
    const pct = readyCards > 0 ? 1 : Math.min(1, (pts % reqPts) / reqPts);

    drawRoundedRectPath(ctx, innerX, barY, innerW, barH, 4);
    ctx.fillStyle = theme.progressTrack;
    ctx.fill();
    if (pct > 0) {
      drawRoundedRectPath(ctx, innerX, barY, Math.max(10, innerW * pct), barH, 4);
      ctx.fillStyle = theme.progressFill;
      ctx.fill();
    }

    const remain = Math.max(0, reqPts - pts);
    ctx.fillStyle = theme.textPrimary;
    ctx.font = `700 ${isIll ? 15 : 18}px "Kantumruy Pro", "Plus Jakarta Sans", sans-serif`;
    const shortStatus =
      readyCards > 0
        ? isEn
          ? `Reward Ready (-$${rewardUsd.toFixed(2)})`
          : `ប្តូរហ្វ្រីបានហើយ (-$${rewardUsd.toFixed(2)})`
        : isEn
          ? `${remain} cup${remain > 1 ? 's' : ''} to Free Drink ($${rewardUsd.toFixed(2)})`
          : `នៅសល់ ${remain} កែវ · ហ្វ្រី $${rewardUsd.toFixed(2)}`;
    ctx.fillText(shortStatus, innerX, barY + 32);

    ctx.textAlign = 'right';
    ctx.fillStyle = theme.textMuted;
    ctx.font = `700 ${isIll ? 15 : 17}px "JetBrains Mono", monospace`;
    ctx.fillText(`${Math.round(pct * 100)}%`, innerX + innerW, barY + 32);
    ctx.textAlign = 'left';

    // Crisp Scannable QR Strip at Bottom (y = CARD_H..H)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, CARD_H, W, STRIP_H);
    ctx.fillStyle = '#E5E7EB';
    ctx.fillRect(0, CARD_H, W, 2);

    const qrPayload = buildMemberStampQrPayload(member.id);
    if (qrPayload) {
      try {
        const qrDataUrl = await QRCode.toDataURL(qrPayload, {
          width: 240,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: { dark: '#0D4A3E', light: '#FFFFFF' },
        });
        const qrImg = await loadImageSafe(qrDataUrl);
        if (qrImg) {
          drawRoundedRectPath(ctx, 34, CARD_H + 14, 120, 120, 14);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.strokeStyle = '#D1D5DB';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.drawImage(qrImg, 40, CARD_H + 20, 108, 108);
        }
      } catch {
        // ignore QR draw failure
      }
    }

    ctx.fillStyle = '#0D4A3E';
    ctx.font = '700 20px "Plus Jakarta Sans", "Kantumruy Pro", sans-serif';
    ctx.fillText(
      isEn ? `${brand} · SCAN TO COLLECT POINTS` : `${brand} · ស្កេន QR សន្សំពិន្ទុកាត`,
      174,
      CARD_H + 54
    );

    ctx.fillStyle = '#1E293B';
    ctx.font = '600 17px "Kantumruy Pro", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `${member.name || (isEn ? 'Member' : 'សមាជិក')} · #${String(member.id)}`,
      174,
      CARD_H + 86
    );

    ctx.fillStyle = '#64748B';
    ctx.font = '500 15px "Kantumruy Pro", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      isEn
        ? 'Show this QR code to staff at checkout to add cup stamps'
        : 'បង្ហាញ QR នេះទៅបុគ្គលិកហាងស្កេនដើម្បីបូកកែវសន្សំ ឬប្តូររង្វាន់',
      174,
      CARD_H + 116
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0D4A3E';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(`${pts}/${reqPts}`, W - 36, CARD_H + 74);
    ctx.fillStyle = '#64748B';
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(isEn ? 'CUPS SAVED' : 'កែវសន្សំ', W - 36, CARD_H + 100);
    ctx.textAlign = 'left';

    ctx.restore();

    // Outer card border
    drawRoundedRectPath(ctx, 2, 2, W - 4, H - 4, 30);
    ctx.strokeStyle = theme.borderColor;
    ctx.lineWidth = 4;
    ctx.stroke();

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `suan-coffee-card-${theme.id}-${String(member.id)}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

export const LoyaltyStampCard: React.FC<LoyaltyStampCardProps> = ({
  lang,
  member,
  shopSettings,
  botUsername,
  authToken,
  compact = false,
  onOrderNow,
  onOpenAuth,
  onUpdateCardStyle,
  onToast,
}) => {
  const isEn = lang === 'en';
  const [savingPng, setSavingPng] = useState(false);
  const [sendingTg, setSendingTg] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [localTpl, setLocalTpl] = useState<string>(() => safeGet(LOCAL_TPL_KEY, ''));
  const [memberQrUrl, setMemberQrUrl] = useState('');

  useEffect(() => {
    if (member?.cardTemplateId) {
      setLocalTpl(member.cardTemplateId);
    }
  }, [member?.cardTemplateId]);

  useEffect(() => {
    if (compact || !member?.id) {
      setMemberQrUrl('');
      return;
    }
    const payload = buildMemberStampQrPayload(member.id);
    if (!payload) return;
    let cancelled = false;
    QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0D4A3E', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setMemberQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) setMemberQrUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [compact, member?.id]);

  const activeTemplateId = (member?.cardTemplateId ||
    localTpl ||
    shopSettings.cardTemplateId ||
    'merry_christmas') as CardTemplateId;

  const theme = resolveCardTemplate(activeTemplateId);
  const cls = TEMPLATE_TAILWIND[theme.id] || TEMPLATE_TAILWIND.merry_christmas;

  const reqPts = Math.max(1, Number(shopSettings.loyaltyRewardPoints) || 10);
  const rewardUsd = Math.max(0.25, Number(shopSettings.loyaltyRewardAmountUsd) || 2.5);
  const pts = member ? Math.max(0, Math.round(Number(member.points) || 0)) : 0;
  const readyCards = Math.floor(pts / reqPts);
  const currentCycleCups = readyCards > 0 ? reqPts : pts % reqPts;
  const remaining = Math.max(0, reqPts - pts);
  const pct = readyCards > 0 ? 100 : Math.min(100, Math.round((currentCycleCups / reqPts) * 100));

  const slotCount = reqPts <= 20 ? reqPts : 10;
  const filledSlots =
    readyCards > 0
      ? slotCount
      : reqPts <= 20
        ? Math.min(slotCount, pts)
        : Math.min(slotCount, Math.round((currentCycleCups / reqPts) * slotCount));

  const gridColsClass =
    slotCount <= 5
      ? 'grid-cols-5'
      : slotCount <= 10
        ? 'grid-cols-5'
        : slotCount <= 12
          ? 'grid-cols-6'
          : 'grid-cols-5';

  const brand = (shopSettings.brandTitle || 'SUAN COFFEE').trim();
  const resolvedLogo = resolveAssetUrl(shopSettings.logoImg, CAFE_ASSETS.logoEmblem);
  const cleanBot = (botUsername || shopSettings.botUsername || '').replace(/^@+/, '').trim();
  const isIllustrated = theme.kind === 'illustrated' && Boolean(theme.imageUrl);

  const applyTemplate = (nextTpl: CardTemplateId) => {
    setLocalTpl(nextTpl);
    safeSet(LOCAL_TPL_KEY, nextTpl);
    if (onUpdateCardStyle) {
      onUpdateCardStyle({ cardTemplateId: nextTpl });
    }
  };

  const handleSaveCardPng = async () => {
    if (!member || savingPng) return;
    setSavingPng(true);
    const ok = await downloadLoyaltyStampCardPng({
      member,
      shopSettings,
      isEn,
      templateId: theme.id,
    });
    setSavingPng(false);
    if (onToast) {
      onToast(
        ok
          ? isEn
            ? 'Member card image saved.'
            : 'បានរក្សាទុករូបភាពកាតសមាជិករួចរាល់។'
          : isEn
            ? 'Could not export card image on this device.'
            : 'មិនអាចទាញយករូបភាពកាតបានទេ។'
      );
    }
  };

  const handleSendCardToTelegram = async () => {
    if (!member || !authToken || sendingTg) return;
    setSendingTg(true);
    try {
      const res = await fetchWithTimeout(
        '/api/auth/me/send-card-telegram',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        },
        10000
      );
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        onToast?.(
          data?.error ||
            (isEn
              ? 'Could not send card to Telegram.'
              : 'មិនអាចផ្ញើកាតចូល Telegram បានទេ។')
        );
        return;
      }
      onToast?.(
        isEn
          ? 'Sent your Member Card & QR Code to Telegram!'
          : 'បានផ្ញើកាតសមាជិក & QR ចូល Telegram របស់អ្នករួចរាល់!'
      );
    } catch {
      onToast?.(
        isEn ? 'Network error sending card to Telegram.' : 'មិនអាចភ្ជាប់ទៅ Server ដើម្បីផ្ញើកាតបានទេ។'
      );
    } finally {
      setSendingTg(false);
    }
  };

  const renderPickerButton = (tpl: (typeof CARD_TEMPLATES)[number]) => {
    const active = tpl.id === theme.id;
    return (
      <button
        key={tpl.id}
        type="button"
        onClick={() => applyTemplate(tpl.id)}
        className={`relative p-1.5 rounded-xl border text-left transition flex flex-col gap-1.5 ${
          active
            ? 'border-[#0D4A3E] bg-emerald-50/70 ring-1 ring-[#0D4A3E] shadow-xs'
            : 'border-stone-200 bg-white hover:bg-stone-50 hover:border-stone-300'
        }`}
      >
        {active && (
          <span className="absolute top-2.5 right-2.5 z-10 w-4 h-4 rounded-full bg-[#0D4A3E] text-white flex items-center justify-center shadow-xs">
            <Check className="w-2.5 h-2.5 stroke-[3]" />
          </span>
        )}
        {tpl.kind === 'illustrated' && tpl.imageUrl ? (
          <div className={`w-full aspect-[16/10] rounded-lg overflow-hidden border ${tpl.swatchBgClass}`}>
            <img
              src={tpl.imageUrl}
              alt={isEn ? tpl.nameEn : tpl.nameKm}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div
            className={`w-full aspect-[16/10] rounded-lg border p-2 flex flex-col justify-between relative overflow-hidden ${tpl.swatchBgClass}`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[8px] font-bold tracking-wider uppercase opacity-85 truncate">
                {brand}
              </span>
              <span className={`w-2 h-2 rounded-full shrink-0 ${tpl.swatchAccentClass}`} />
            </div>
            <div className="grid grid-cols-5 gap-1">
              {[0, 1, 2, 3, 4].map((dot) => (
                <span
                  key={dot}
                  className={`h-1.5 rounded-full ${
                    dot < 3 ? tpl.swatchAccentClass : 'bg-current opacity-20'
                  }`}
                />
              ))}
            </div>
          </div>
        )}
        <span className="text-[11px] font-semibold text-slate-800 truncate w-full px-0.5">
          {isEn ? tpl.nameEn : tpl.nameKm}
        </span>
      </button>
    );
  };

  const panelPosClass =
    !isIllustrated
      ? 'relative z-10 h-full p-3.5 sm:p-5 flex flex-col justify-between gap-2 sm:gap-2.5'
      : theme.panelAlign === 'left'
        ? 'absolute z-10 top-1/2 -translate-y-1/2 left-2.5 sm:left-4 w-[58%] sm:w-[52%] rounded-xl sm:rounded-2xl p-2 sm:p-3 flex flex-col gap-1.5 sm:gap-2'
        : theme.panelAlign === 'center'
          ? 'absolute z-10 bottom-2.5 sm:bottom-3.5 left-1/2 -translate-x-1/2 w-[66%] sm:w-[54%] rounded-xl sm:rounded-2xl p-2 sm:p-3 flex flex-col gap-1.5 sm:gap-2'
          : 'absolute z-10 top-1/2 -translate-y-1/2 right-2.5 sm:right-4 w-[58%] sm:w-[52%] rounded-xl sm:rounded-2xl p-2 sm:p-3 flex flex-col gap-1.5 sm:gap-2';

  return (
    <div className="space-y-3">
      {/* Sleek Horizontal Membership Card — Compact proportion for both Phone and PC */}
      <div
        className={`relative w-full aspect-[16/10] sm:aspect-[16/9] overflow-hidden rounded-2xl sm:rounded-[22px] shadow-[0_18px_40px_-14px_rgba(20,25,22,0.28)] ring-1 ring-inset ${
          theme.isDarkSurface ? 'ring-white/15' : 'ring-black/5'
        } ${cls.outerFrame} ${cls.cardBg}`}
      >
        {/* Full Horizontal Artwork Background (Characters stay cleanly visible) */}
        {isIllustrated && theme.imageUrl && (
          <img
            src={theme.imageUrl}
            alt={isEn ? theme.nameEn : theme.nameKm}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
          />
        )}

        {/* Delicate Geometric Sheen & Hairline Frame on Minimalist Cardstock */}
        {!isIllustrated && (
          <>
            <div
              className={`pointer-events-none absolute -right-12 -top-12 w-48 h-48 sm:w-64 sm:h-64 rounded-full border ${
                theme.isDarkSurface ? 'border-white/[0.07]' : 'border-black/[0.04]'
              }`}
            />
            <div
              className={`pointer-events-none absolute -right-4 -top-4 w-32 h-32 sm:w-44 sm:h-44 rounded-full border ${
                theme.isDarkSurface ? 'border-white/[0.08]' : 'border-black/[0.05]'
              }`}
            />
            <div className={`pointer-events-none absolute inset-2.5 sm:inset-3 rounded-xl sm:rounded-2xl border ${cls.innerFrame}`} />
          </>
        )}

        {/* Crisp Foreground Stamp Panel */}
        <div
          className={`${panelPosClass} ${
            isIllustrated
              ? `${cls.panelSurface} shadow-[0_8px_24px_-6px_rgba(0,0,0,0.22)]`
              : ''
          }`}
        >
          {/* Top Compact Header: Logo + Shop + Member Name | Cup Counter */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={resolvedLogo}
                alt={brand}
                referrerPolicy="no-referrer"
                onError={(e) => handleImgFallback(e, CAFE_ASSETS.logoEmblem)}
                className={`${
                  isIllustrated ? 'w-6 h-6 sm:w-8 sm:h-8' : 'w-8 h-8 sm:w-10 sm:h-10'
                } rounded-lg object-cover border border-black/15 shrink-0 bg-white shadow-xs`}
              />
              <div className="min-w-0">
                <p
                  className={`font-extrabold tracking-tight truncate leading-tight ${
                    isIllustrated ? 'text-[10px] sm:text-xs' : 'text-xs sm:text-base'
                  } ${cls.brandText}`}
                >
                  {brand}
                </p>
                <div className="flex items-center gap-1 min-w-0">
                  <p
                    className={`font-medium truncate leading-tight ${
                      isIllustrated ? 'text-[9px] sm:text-[11px]' : 'text-[11px] sm:text-xs'
                    } ${cls.mutedText}`}
                  >
                    {member ? `${member.name} · #${member.id}` : isEn ? 'Member Card' : 'កាតសមាជិក'}
                  </p>
                  {member && (member.phoneVerified || member.telegramVerified) && (
                    <CheckCircle2 className={`w-3 h-3 shrink-0 ${cls.verifiedIcon}`} />
                  )}
                </div>
              </div>
            </div>

            <span
              className={`font-mono-num font-extrabold tabular-nums shrink-0 leading-none ${
                isIllustrated ? 'text-xs sm:text-base' : 'text-lg sm:text-2xl'
              } ${cls.scoreText}`}
            >
              {pts}
              <span className={`font-semibold opacity-65 ${isIllustrated ? 'text-[10px] sm:text-xs' : 'text-xs sm:text-sm'}`}>
                /{reqPts}
              </span>
            </span>
          </div>

          {/* Clean Circular Cup Stamp Grid — Crisp 01..10 numbers on every slot */}
          <div className={`rounded-xl sm:rounded-2xl ${isIllustrated ? 'p-1.5 sm:p-2' : 'p-2 sm:p-3'} ${cls.trayBox}`}>
            <div className={`grid ${gridColsClass} ${isIllustrated ? 'gap-1 sm:gap-1.5' : 'gap-2 sm:gap-2.5'} place-items-center`}>
              {Array.from({ length: slotCount }, (_, idx) => {
                const isStamped = idx < filledSlots;
                const isRewardSlot = idx === slotCount - 1;
                const slotLabel = String(idx + 1).padStart(2, '0');
                return (
                  <div
                    key={`cup-slot-${idx}`}
                    title={isRewardSlot ? (isEn ? 'Free Drink Slot' : 'កែវប្តូរហ្វ្រី') : `#${slotLabel}`}
                    className={`relative ${
                      isIllustrated
                        ? 'w-6 h-6 sm:w-8 sm:h-8'
                        : 'w-8 h-8 sm:w-10 sm:h-10'
                    } rounded-full border flex items-center justify-center transition-transform ${
                      isStamped
                        ? isRewardSlot
                          ? 'bg-[#B9131C] text-white border-[#8E0E15] shadow-xs'
                          : cls.stampedCircle
                        : isRewardSlot
                          ? cls.rewardCircleOpen
                          : cls.openCircle
                    }`}
                  >
                    <span
                      className={`font-mono-num ${
                        isIllustrated ? 'text-[9px] sm:text-[11px]' : 'text-[10px] sm:text-xs'
                      } font-extrabold tabular-nums leading-none`}
                    >
                      {slotLabel}
                    </span>
                    {isStamped && (
                      <span
                        className={`absolute -top-0.5 -right-0.5 ${
                          isIllustrated ? 'w-3 h-3 sm:w-3.5 sm:h-3.5' : 'w-3.5 h-3.5 sm:w-4 sm:h-4'
                        } rounded-full bg-white ${
                          isRewardSlot ? 'text-[#B9131C] border-[#B9131C]' : 'text-[#0D4A3E] border-[#0D4A3E]'
                        } border flex items-center justify-center shadow-xs`}
                      >
                        <Check className="w-2 h-2 sm:w-2.5 sm:h-2.5 stroke-[3.2]" />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Slim Progress Footer */}
          <div className="space-y-1">
            <div className={`h-1.5 w-full rounded-full overflow-hidden ${cls.progressTrack}`}>
              <div
                className={`h-full rounded-full transition-all duration-300 ${cls.progressFill}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div
              className={`flex items-center justify-between gap-2 font-semibold ${
                isIllustrated ? 'text-[9px] sm:text-[11px]' : 'text-[11px] sm:text-xs'
              }`}
            >
              <span className={`truncate ${cls.brandText}`}>
                {readyCards > 0
                  ? isEn
                    ? `Free Drink Ready (-$${rewardUsd.toFixed(2)})`
                    : `ប្តូរហ្វ្រីបាន (-$${rewardUsd.toFixed(2)})`
                  : member
                    ? isEn
                      ? `${remaining} more · Free $${rewardUsd.toFixed(2)}`
                      : `សល់ ${remaining} កែវ · ហ្វ្រី $${rewardUsd.toFixed(2)}`
                    : isEn
                      ? `${reqPts} cups = Free $${rewardUsd.toFixed(2)}`
                      : `${reqPts} កែវ = ហ្វ្រី $${rewardUsd.toFixed(2)}`}
              </span>
              <span className={`font-mono-num font-bold tabular-nums shrink-0 ${cls.scoreText}`}>
                {pct}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Template Switcher, Scannable Stamp QR & Card Action Controls */}
      {!compact && (
        <div className="space-y-2.5">
          {/* Scannable Member Loyalty QR Code Panel */}
          {member && memberQrUrl && (
            <div className="bg-white border border-stone-200 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3.5 sm:gap-4 shadow-xs">
              <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl bg-white border border-stone-200 p-1.5 flex items-center justify-center">
                <img
                  src={memberQrUrl}
                  alt={isEn ? 'Member Stamp QR Code' : 'QR កូដសន្សំពិន្ទុកាតសមាជិក'}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5 text-slate-900">
                  <QrCode className="w-4 h-4 text-[#0D4A3E] shrink-0" />
                  <p className="text-xs sm:text-sm font-bold truncate">
                    {isEn ? 'Scan QR to Collect Cups' : 'ស្កេន QR នេះដើម្បីសន្សំពិន្ទុ'}
                  </p>
                </div>
                <p className="font-mono-num text-[11px] font-semibold text-[#0D4A3E] truncate">
                  #{member.id} · {pts}/{reqPts} {isEn ? 'cups' : 'កែវ'}
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {isEn
                    ? 'Show this QR code to staff at checkout to earn cup stamps or redeem rewards.'
                    : 'បង្ហាញ QR នេះទៅបុគ្គលិកហាងស្កេន ដើម្បីបូកកែវសន្សំចូលកាត ឬប្តូររង្វាន់ភ្លាមៗ។'}
                </p>
              </div>
            </div>
          )}

          {/* 10 Templates Picker (5 Simple + 5 Illustrated Horizontal Cards) */}
          <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowPicker((v) => !v)}
              className="w-full min-h-[46px] px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-stone-50 transition"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Palette className="w-4 h-4 text-[#0D4A3E] shrink-0" />
                <span className="text-xs sm:text-sm font-semibold text-slate-800 truncate">
                  {isEn
                    ? `Card Template: ${theme.nameEn}`
                    : `ម៉ូតកាតកំពុងប្រើ៖ ${theme.nameKm}`}
                </span>
              </span>
              <span className="text-xs font-bold text-[#0D4A3E] shrink-0">
                {showPicker ? (isEn ? 'Done' : 'រួចរាល់') : isEn ? 'Choose Template' : 'ប្តូរម៉ូតកាត'}
              </span>
            </button>

            {showPicker && (
              <div className="px-3.5 sm:px-4 pb-4 pt-3 border-t border-stone-100 space-y-3.5">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 mb-2">
                    {isEn ? 'Simple & Minimalist (5)' : 'ម៉ូតសាមញ្ញស្អាត (៥ ម៉ូត)'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {MINIMAL_TEMPLATES.map(renderPickerButton)}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-stone-100">
                  <p className="text-[11px] font-semibold text-slate-500 mb-2">
                    {isEn ? 'Illustrated Background (5)' : 'ម៉ូតផ្ទៃរូបភាពគំនូរ (៥ ម៉ូត)'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {ILLUSTRATED_TEMPLATES.map(renderPickerButton)}
                  </div>
                </div>
              </div>
            )}
          </div>

          {member ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={savingPng}
                onClick={handleSaveCardPng}
                className="min-h-[44px] px-3 py-2 bg-white hover:bg-stone-50 text-slate-800 border border-stone-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {savingPng ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Download className="w-4 h-4 shrink-0" />
                )}
                <span>{isEn ? 'Save Card + QR PNG' : 'រក្សាទុកកាត & QR'}</span>
              </button>

              {onOrderNow ? (
                <button
                  type="button"
                  onClick={onOrderNow}
                  className="min-h-[44px] px-3 py-2 bg-[#0D4A3E] hover:bg-[#09362D] text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition whitespace-nowrap shrink-0"
                >
                  <span>
                    {readyCards > 0
                      ? isEn
                        ? 'Redeem at Checkout'
                        : 'ប្រើកាតកម្ម៉ង់ឥឡូវ'
                      : isEn
                        ? 'Order Drinks'
                        : 'កម្ម៉ង់សន្សំកែវ'}
                  </span>
                </button>
              ) : (
                <div className="min-h-[44px] px-3 py-2 bg-stone-50 text-slate-800 border border-stone-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#0D4A3E] shrink-0" />
                  <span className="font-mono-num tabular-nums">
                    {pts} {isEn ? 'Cups Total' : 'កែវសរុប'}
                  </span>
                </div>
              )}
            </div>
          ) : (
            onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="w-full min-h-[44px] px-4 py-2 bg-[#0D4A3E] hover:bg-[#09362D] text-white rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition"
              >
                <UserCheck className="w-4 h-4 text-[#E6D1A2] shrink-0" />
                <span>
                  {isEn
                    ? 'Sign In or Connect Telegram'
                    : 'ចូលគណនី ឬភ្ជាប់ Telegram ដើម្បីប្រើកាត'}
                </span>
              </button>
            )
          )}

          {member?.telegramId && authToken && (
            <button
              type="button"
              disabled={sendingTg}
              onClick={handleSendCardToTelegram}
              className="w-full min-h-[44px] px-3.5 py-2 bg-[#E8F2EF] hover:bg-[#d8ebe5] border border-[#0D4A3E]/20 text-[#0D4A3E] rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {sendingTg ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Send className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isEn
                  ? 'Send My Card & QR to Telegram Chat'
                  : 'ផ្ញើកាត & QR ចូលក្នុង Telegram ខ្ញុំ'}
              </span>
            </button>
          )}

          {cleanBot && (
            <a
              href={`https://t.me/${encodeURIComponent(cleanBot)}?start=card`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] px-3.5 py-2 bg-white hover:bg-stone-50 border border-stone-200 text-slate-700 rounded-xl text-xs font-medium flex items-center justify-between gap-2 transition"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Send className="w-3.5 h-3.5 shrink-0 text-[#0088cc]" />
                <span className="truncate">
                  {isEn
                    ? `Open Card & QR in Telegram Bot (@${cleanBot} · /card)`
                    : `បើកកាត & QR ក្នុង Telegram Bot (@${cleanBot} · /card)`}
                </span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </a>
          )}
        </div>
      )}
    </div>
  );
};
