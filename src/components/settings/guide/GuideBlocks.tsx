import type { GuideBlock } from "@/types/guide";
import { renderInline } from "./inlineText";
import error20OrangeIcon from "@/assets/etc/error20OrangeIcon.svg";
import lightbulb20GreenIcon from "@/assets/etc/lightbulb20GreenIcon.svg";

// 가이드 상세 본문 — 피그마 '가이드 상세 화면'(9743-53957)
// - 소제목(heading)마다 한 묶음: 묶음 안 간격 8, 묶음 사이 20
// - 소제목 Title(sb)/medium #0B0E0F. 바로 아래가 표면 표 제목이라 Title(sb)/small
// - 인용(quote): 왼쪽 3px #BABCBE 막대 + 간격 12
//     · 맨 앞 소개 문장 = Label(rg)/small #6F7173 · 소제목 아래 = Body(md)/small #0B0E0F(굵게 표시 600)
// - 목록: '•' + 공백, Label(rg)/small #3D3F41, 항목 간격 6(들여쓰기 없음)
// - 표: 바깥 테두리 없음. 머리 #F9FAFB·위아래 1px #E4E4E4·여백 16/8·Title(sb)/small #3D3F41,
//   행 여백 16/12·아래 1px #E4E4E4, 첫 칸 132px Title(sb)/small #242628, 나머지 Body(md)/small #6F7173, 칸 간격 12
// - 강조 상자(callout): #F9FAFB·둥글기 12·여백 20. 제목 Title(sb)/small #242628 + 본문 Label(rg)/small #3D3F41
//     (아이콘 없으면 간격 12, 아이콘 20 있으면 아이콘과 12·제목과 본문 6)
// - 요약 상자(summary): #F9FAFB·둥글기 10·여백 14/11, Title(sb)/small #3D3F41
// - 카드(cards): #F9FAFB·둥글기 10·여백 14/12·간격 4, 제목 Title(sb)/small #0B0E0F + 흐름 Body(md)/xsmall #3D3F41

const BODY = "typo-label-sm text-text-normal-neutral";
const CALLOUT_ICON = { error: error20OrangeIcon, lightbulb: lightbulb20GreenIcon } as const;

function Block({ block, small, lead }: { block: GuideBlock; small?: boolean; lead?: boolean }) {
  switch (block.type) {
    case "heading":
      return <h3 className={small ? "typo-title-sm text-text-normal-strong" : "typo-title-md text-text-normal-strong"}>{block.text}</h3>;
    case "paragraph":
      return <p className={BODY}>{renderInline(block.text)}</p>;
    case "quote":
      return (
        <div className="flex items-stretch gap-3">
          <span className="w-[3px] shrink-0 bg-[#BABCBE]" aria-hidden />
          <p className={`flex-1 min-w-0 ${lead ? "typo-label-sm text-text-normal-alternative" : "typo-body-sm text-text-normal-strong"}`}>
            {renderInline(block.text)}
          </p>
        </div>
      );
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag className={`flex flex-col gap-1.5 ${BODY}`}>
          {block.items.map((item, j) => (
            <li key={j} className="flex items-center gap-2">
              <span className="shrink-0 self-start">{block.ordered ? `${j + 1}.` : "•"}</span>
              <span className="flex-1 min-w-0">{renderInline(item)}</span>
            </li>
          ))}
        </Tag>
      );
    }
    case "table": {
      // 칸 폭 — 첫 칸 132, 3칸 표면 마지막 칸 232(피그마), 나머지는 남는 폭. compact 표는 칸 폭 균등
      const n = block.headers.length;
      const col = (c: number) =>
        block.compact
          ? "flex-1 min-w-0 pl-3.5 pr-2"
          : c === 0
            ? "w-[132px] shrink-0"
            : n === 3 && c === 2
              ? "w-[232px] shrink-0"
              : "flex-1 min-w-0";
      const last = n - 1;
      const cellText = (c: number) =>
        block.compact
          ? "typo-label-xs text-text-normal-neutral"
          : c === 0
            ? "typo-title-sm text-text-normal-normal"
            : block.noteCol && c === last
              ? "typo-body-xs text-text-normal-alternative"
              : "typo-body-sm text-text-normal-alternative";
      const headText = (c: number) =>
        block.compact || (block.noteCol && c === last) ? "typo-title-xs text-text-normal-neutral" : "typo-title-sm text-text-normal-neutral";
      return (
        <div className="w-full overflow-x-auto">
          <div className="flex min-w-full flex-col">
            <div className={`flex items-center border-y border-line-normal-alternative bg-fill-normal-strong py-2 ${block.compact ? "" : "gap-3 px-4"}`}>
              {block.headers.map((h, c) => (
                <span key={h} className={`${col(c)} ${headText(c)}`}>
                  {h}
                </span>
              ))}
            </div>
            {block.rows.map((row, r) => (
              <div key={r} className={`flex items-center border-b border-line-normal-alternative bg-white py-3 ${block.compact ? "" : "gap-3 px-4"}`}>
                {row.map((cell, c) => (
                  <span key={c} className={`${col(c)} ${cellText(c)}`}>
                    {renderInline(cell)}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      );
    }
    case "callout":
      return block.icon ? (
        <div className="flex items-start gap-3 rounded-lg bg-fill-normal-strong p-5">
          <img src={CALLOUT_ICON[block.icon]} alt="" className="size-5 shrink-0" />
          <div className="flex flex-1 min-w-0 flex-col gap-1.5">
            {block.title && <p className="typo-title-sm text-text-normal-normal">{block.title}</p>}
            <p className={BODY}>{renderInline(block.text)}</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-lg bg-fill-normal-strong p-5">
          {block.title && <p className="typo-title-sm text-text-normal-normal">{block.title}</p>}
          <p className={BODY}>{renderInline(block.text)}</p>
        </div>
      );
    case "summary":
      return (
        <p className="whitespace-pre-wrap rounded-[10px] bg-fill-normal-strong px-3.5 py-[11px] typo-title-sm text-text-normal-neutral">
          {renderInline(block.text)}
        </p>
      );
    case "cards":
      return (
        <div className="flex flex-col gap-2">
          {block.items.map((it) => (
            <div key={it.title} className="flex flex-col gap-1 rounded-[10px] bg-fill-normal-strong px-3.5 py-3">
              <p className="typo-title-sm text-text-normal-strong">{it.title}</p>
              <p className="typo-body-xs text-text-normal-neutral">{renderInline(it.text)}</p>
            </div>
          ))}
        </div>
      );
    case "note":
      return <p className="typo-body-xs text-text-normal-assistive">{renderInline(block.text)}</p>;
    case "image":
      return <img src={block.src} alt={block.alt ?? ""} className="w-full rounded-lg border border-line-normal-alternative" />;
    default:
      return null;
  }
}

export default function GuideBlocks({ blocks }: { blocks: GuideBlock[] }) {
  if (blocks.length === 0) {
    return <p className="py-8 text-center typo-label-sm text-text-normal-assistive">콘텐츠 준비 중입니다.</p>;
  }

  // 소제목에서 다음 소제목 전까지를 한 묶음으로. 강조·요약 상자, 소제목 없는 소개 문장은 따로 한 묶음.
  const sections: GuideBlock[][] = [];
  for (const b of blocks) {
    const standalone = b.type === "callout" || b.type === "summary";
    const prev = sections[sections.length - 1];
    if (b.type === "heading" || standalone || !prev || prev[0]?.type === "callout" || prev[0]?.type === "summary") sections.push([b]);
    else prev.push(b);
  }

  return (
    <div className="flex flex-col gap-5 break-keep">
      {sections.map((sec, i) => (
        <div key={i} className="flex flex-col gap-2">
          {sec.map((b, j) => (
            <Block
              key={j}
              block={b}
              small={b.type === "heading" && sec[j + 1]?.type === "table"}
              lead={b.type === "quote" && sec[0].type !== "heading"}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
