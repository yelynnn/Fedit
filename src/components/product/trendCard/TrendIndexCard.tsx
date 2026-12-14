import { useEffect, useState } from "react";
import { GetTrendCard } from "@/apis/DashBoardAPI";
import type { TrendCardDto, TrendSnapshotDetailDto } from "@/types/Main";
import TrendIndexBoxMock from "../TrendIndexBoxMock";
import RankChart from "./RankChart";
import {
  CardHead,
  ChartBox,
  SourceChip,
  StatusBadge,
  Tile,
  ZoneBand,
} from "./TrendCardParts";
import {
  TONE_TEXT,
  defaultPeriod,
  delta,
  deltaClassOf,
  fmt,
  hasPriceHistory,
  isNewEntry,
  mmdd,
  observedWeeks,
  pctTone,
  pointsIn,
  priceSegments,
  rankStat,
  signed,
  signedPct,
  won,
  zoneTone,
  type TrendPeriod,
} from "./trendCardModel";

/**
 * 상품 상세 "트렌드 지수" 카드(피그마 '트렌드 지수 케이스_1022').
 * /trendIndex/{itemCode}/card 를 못 받으면(확장 상품 등) 기존 카드(TrendIndexBoxMock)를 그대로 보인다.
 */
export default function TrendIndexCard({
  itemCode,
  fallback,
  fallbackLoading,
}: {
  itemCode: string | null | undefined;
  fallback: TrendSnapshotDetailDto | null;
  fallbackLoading?: boolean;
}) {
  const [card, setCard] = useState<TrendCardDto | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "fail">("loading");

  useEffect(() => {
    if (!itemCode) {
      setState("fail");
      return;
    }
    let canceled = false;
    setState("loading");
    GetTrendCard(itemCode)
      .then((res) => {
        if (canceled) return;
        setCard(res);
        setState("ok");
      })
      .catch(() => {
        if (!canceled) setState("fail");
      });
    return () => {
      canceled = true;
    };
  }, [itemCode]);

  if (state === "fail") return <TrendIndexBoxMock data={fallback} isLoading={fallbackLoading} />;
  if (state === "loading" || !card)
    return (
      <div className="flex h-[120px] w-full items-center justify-center rounded-[12px] border border-line-alt">
        <span className="typo-body-sm text-tx-alt">불러오는 중...</span>
      </div>
    );
  // 상품이 바뀌면 기간 선택도 그 상품 데이터 기준으로 다시 잡는다
  return <TrendCardView key={itemCode ?? ""} card={card} />;
}

export function TrendCardView({ card }: { card: TrendCardDto }) {
  const [period, setPeriod] = useState<TrendPeriod>(() => defaultPeriod(card));
  if (card.mode === "ranked") return <RankedCard card={card} period={period} onPeriod={setPeriod} />;
  return <CompareCard card={card} />;
}

function RankedCard({
  card,
  period,
  onPeriod,
}: {
  card: TrendCardDto;
  period: TrendPeriod;
  onPeriod: (p: TrendPeriod) => void;
}) {
  const category = card.category ?? "카테고리";
  const tone = zoneTone(card.zone);
  const badgeTone = pctTone(card.vs_avg_pct);
  const rs = rankStat(card, period);

  // 가격 타일
  const segs = priceSegments(card, period);
  const history = hasPriceHistory(card, period);
  const prices = pointsIn(card, period).map((p) => p.price).filter((v): v is number => v != null);
  const priceChange =
    history && prices[0] !== prices[prices.length - 1]
      ? Math.round(((prices[prices.length - 1] - prices[0]) / prices[0]) * 100)
      : null;
  const priceSub = !history
    ? isNewEntry(card, period) && prices.length === 1
      ? "진입가 유지"
      : "가격 이력 수집 중"
    : segs.length === 1
      ? `${period}주 변동 없음`
      : (
          <span className="flex items-center gap-1">
            <span>{period}주</span>
            <span>{`${fmt(Math.min(...prices))}~${won(Math.max(...prices))}`}</span>
          </span>
        );

  const likesDelta = delta(card, period, "likes");
  const reviewsDelta = delta(card, period, "reviews");

  return (
    <div className="flex w-full flex-col items-start gap-4 rounded-[12px]">
      <div className="flex w-full flex-col items-start gap-3">
        <CardHead
          chip={
            <SourceChip
              platform={card.platform}
              left={`관측 ${observedWeeks(card, period)}주`}
              right={`${category} 카테고리 내`}
            />
          }
        />
        <div className="flex w-full items-start gap-8">
          <div className="flex min-w-px flex-1 items-center gap-2 overflow-clip">
            <span className="typo-title-xl whitespace-nowrap text-tx-strong">{card.score}점</span>
            {card.vs_avg_pct != null && (
              <StatusBadge tone={badgeTone}>
                <span className="text-tx-alt">평균 대비</span>
                <span className={TONE_TEXT[badgeTone]}>{signedPct(card.vs_avg_pct)}</span>
              </StatusBadge>
            )}
          </div>
          {card.zone && <ZoneBand zone={card.zone} tone={tone} />}
        </div>
      </div>

      <div className="flex w-full items-start gap-3 overflow-clip">
        <Tile
          label="랭킹"
          value={rs ? `${rs.rank}위` : "—"}
          delta={
            rs == null
              ? null
              : rs.newEntry
                ? "신규 진입"
                : rs.change != null
                  ? rs.change === 0
                    ? "변동 없음"
                    : `${signed(rs.change)}계단`
                  : null
          }
          deltaClass={rs?.newEntry ? TONE_TEXT.steady : deltaClassOf(rs?.change)}
          sub={card.list_size ? `${category} ${fmt(card.list_size)}개 중` : `${category} 랭킹`}
        />
        <Tile
          label="가격"
          value={card.price != null ? won(card.price) : "—"}
          delta={priceChange != null ? signedPct(priceChange) : null}
          deltaClass={deltaClassOf(priceChange)}
          sub={priceSub}
        />
        <LikesTile card={card} delta={likesDelta} />
        <ReviewsTile card={card} delta={reviewsDelta} />
      </div>

      <ChartBox title="랭킹" right={`${category} 기준`}>
        <RankChart card={card} period={period} onPeriod={onPeriod} />
      </ChartBox>
    </div>
  );
}

function LikesTile({ card, delta: d, unit }: { card: TrendCardDto; delta?: number | null; unit?: string }) {
  if (card.likes == null || card.likes === 0)
    return <Tile label="찜" value="—" sub="등록된 찜 없음" />;
  return (
    <Tile
      label="찜"
      value={`${fmt(card.likes)}${unit ?? ""}`}
      delta={d != null && d !== 0 ? signed(d) : null}
      deltaClass={deltaClassOf(d)}
      sub={card.likes_top_pct != null ? `카테고리 상위 ${card.likes_top_pct}%` : "—"}
    />
  );
}

function ReviewsTile({ card, delta: d }: { card: TrendCardDto; delta?: number | null }) {
  if (card.reviews == null || card.reviews === 0)
    return <Tile label="리뷰" value="—" sub="등록된 리뷰 없음" />;
  return (
    <Tile
      label="리뷰"
      value={fmt(card.reviews)}
      delta={d != null && d !== 0 ? signed(d) : null}
      deltaClass={deltaClassOf(d)}
      sub={card.rating != null ? `평점 ${card.rating.toFixed(1)} / 5` : "평점 없음"}
    />
  );
}

/** 집계 전(랭킹 밖) · 점수 없음(자사몰) */
function CompareCard({ card }: { card: TrendCardDto }) {
  const own = card.mode === "own_mall";
  const category = card.category ?? "카테고리";
  const pos = card.price_position;
  const scope = own ? "자사몰" : "카테고리";

  return (
    <div className="flex w-full flex-col items-start gap-4 rounded-[12px]">
      <div className="flex w-full flex-col items-start gap-3">
        <CardHead
          chip={
            <SourceChip
              platform={own ? null : card.platform}
              left={`최근 업데이트 ${mmdd(card.updated_at ?? card.as_of)}`}
              right={own ? "자사몰 기준" : `${category} 카테고리 내`}
            />
          }
        />
        <div className="flex w-full items-start gap-8">
          <div className="flex min-w-px flex-1 items-center gap-2 overflow-clip">
            <span className="typo-title-xl whitespace-nowrap text-tx-strong">{own ? "점수 없음" : "집계 전"}</span>
            <StatusBadge tone="steady" muted>
              <span className="text-tx-default">
                {own ? "자사몰은 랭킹을 제공하지 않아요" : "랭킹 진입 시 집계돼요"}
              </span>
            </StatusBadge>
          </div>
        </div>
      </div>

      <div className="flex w-full items-start gap-3 overflow-clip">
        {/* 랭킹이 없는 카드는 랭킹 칸 대신 검색량(브랜드 네이버 주간 검색량) */}
        <Tile
          label="검색량"
          value={card.search_volume != null ? fmt(card.search_volume) : "—"}
          sub={card.search_top_pct != null ? `브랜드 상위 ${card.search_top_pct}%` : "검색량 집계 전"}
        />
        <Tile
          label="가격"
          value={card.price != null ? won(card.price) : "—"}
          sub={pos ? `${scope} 상위 ${pos.top_pct}%` : "비교 데이터 없음"}
        />
        <LikesTile card={card} unit="개" />
        <ReviewsTile card={card} />
      </div>

      <ChartBox
        title="상품 비교"
        right={pos ? `${own ? "자사몰 상품" : "유사 상품"} ${fmt(pos.count)}개 기준` : ""}
      >
        <div className="flex w-full flex-col items-start gap-3">
          <div className="flex w-full items-center gap-3">
            <span className="typo-title-sm w-12 shrink-0 text-tx-default">가격</span>
            {pos && card.price != null ? (
              <PriceRail price={card.price} pos={pos} dot={!own} />
            ) : (
              <span className="typo-body-sm text-tx-alt">비교할 가격 데이터가 없어요</span>
            )}
          </div>
          {!own && card.keywords.length > 0 && (
            <div className="flex w-full items-center gap-3 overflow-clip">
              <span className="typo-title-sm w-12 shrink-0 text-tx-default">검색어</span>
              <div className="flex items-start gap-2 overflow-clip">
                {card.keywords.map((k) => (
                  <span
                    key={k}
                    className="typo-body-sm shrink-0 whitespace-nowrap rounded-[8px] border border-line-alt bg-fill-bg-strong px-[10px] py-[5px] text-tx-default"
                  >
                    {k}
                  </span>
                ))}
              </div>
            </div>
          )}
          {own && (
            <div className="typo-body-sm flex w-full items-center gap-3 overflow-clip">
              <span className="typo-title-sm w-12 shrink-0 text-tx-default">찜</span>
              <span className="whitespace-nowrap text-tx-alt">
                {card.likes ? `찜 ${fmt(card.likes)}개` : "등록된 찜이 없어요"}
              </span>
            </div>
          )}
          <div className="typo-body-sm flex w-full items-center gap-3 overflow-clip">
            <span className="typo-title-sm w-12 shrink-0 text-tx-default">리뷰</span>
            <span className="whitespace-nowrap text-tx-alt">
              {card.reviews
                ? `리뷰 ${fmt(card.reviews)}개${card.rating != null ? ` · 평점 ${card.rating.toFixed(1)}` : ""}`
                : "등록된 리뷰가 없어요"}
            </span>
          </div>
        </div>
        <p className="typo-body-sm w-full text-tx-alt">
          {own
            ? "자사몰 상품은 랭킹 대신 가격 비교 데이터를 제공해요."
            : "랭킹 진입 이력이 없어 현재 상품의 비교 데이터를 제공해요."}
        </p>
      </ChartBox>
    </div>
  );
}

/**
 * 가격 위치 레일(피그마 620×76). 가격 분포가 한쪽으로 몰려 있어 가격이 아니라 "상위 N%" 비율로 놓는다.
 * 왼쪽=저가, 오른쪽=고가.
 */
function PriceRail({
  price,
  pos,
  dot,
}: {
  price: number;
  pos: NonNullable<TrendCardDto["price_position"]>;
  dot: boolean;
}) {
  const at = (topPct: number) => `${Math.min(100, Math.max(0, 100 - topPct))}%`;
  const meanLeft = at(pos.mean_top_pct);
  const myLeft = at(pos.top_pct);
  const myPct = 100 - pos.top_pct;
  // 양 끝에서는 말풍선이 레일 밖으로 나가지 않게 한쪽에 붙인다
  const calloutShift = myPct < 15 ? "translateX(-12px)" : myPct > 85 ? "translateX(calc(-100% + 12px))" : "translateX(-50%)";
  return (
    <div className="relative h-[76px] min-w-px flex-1">
      <span className="typo-label-xs absolute left-0 top-0 whitespace-nowrap text-tx-alt">저가</span>
      <span className="typo-label-xs absolute right-0 top-0 whitespace-nowrap text-tx-alt">고가</span>
      <span
        className="typo-label-xs absolute top-0 -translate-x-1/2 whitespace-nowrap text-tx-alt"
        style={{ left: meanLeft }}
      >
        평균 {won(pos.mean)}
      </span>
      <div className="absolute left-0 right-0 top-[22px] h-[6px] rounded-[3px] bg-fill-inactive" />
      <div className="absolute top-[17px] h-4 w-[2px] -translate-x-1/2 bg-line-default" style={{ left: meanLeft }} />
      <div className="absolute top-[19px] size-3 -translate-x-1/2 rounded-full bg-tx-default" style={{ left: myLeft }} />
      <div className="absolute top-[31px] h-3 w-px -translate-x-1/2 bg-line-default" style={{ left: myLeft }} />
      <div
        className="absolute top-[43px] flex items-center gap-[6px] overflow-clip whitespace-nowrap rounded-[8px] border border-line-alt bg-fill-bg-strong px-[10px] py-[5px]"
        style={{ left: myLeft, transform: calloutShift }}
      >
        <span className="typo-title-sm text-tx-strong">{won(price)}</span>
        {dot && <span className="size-[6px] shrink-0 rounded-full bg-fill-pressed" />}
        <span className="typo-body-sm text-tx-default">상위 {pos.top_pct}%</span>
      </div>
    </div>
  );
}
