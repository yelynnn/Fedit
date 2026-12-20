import { useEffect, useMemo, useState } from "react";
import { Icon } from "@iconify/react";
import dayjs from "dayjs";
import {
  GetAdminCafe24Malls,
  PostConfirmCafe24Brand,
  PatchCafe24BrandType,
  type AdminCafe24Mall,
} from "@/apis/AdminAPI";
import { GetBrandList } from "@/apis/AnalysisAPI";

type BrandMenu = { categories?: { label: string; brands: string[] }[] };

// API 는 상태를 소문자(installed 등)로 준다 — 비교는 대문자로 맞춰서
const STATUS_LABEL: Record<string, string> = {
  INSTALLED: "설치됨",
  UNINSTALLED: "삭제됨",
  REAUTH_REQUIRED: "재인증 필요",
};
const statusOf = (s?: string | null) => (s ?? "").toUpperCase();

/** 새 브랜드 유형 기본값 — 관리자가 바꿀 수 있다 */
const DEFAULT_BRAND_TYPE = "디자이너";

function formatDate(value?: string | null) {
  if (!value) return "-";
  const d = dayjs(value);
  return d.isValid() ? d.format("YYYY.MM.DD HH:mm") : value;
}

const norm = (s: string) => s.trim().toLowerCase();

function MallRow({
  mall,
  brandNames,
  brandTypes,
  onConfirmed,
}: {
  mall: AdminCafe24Mall;
  brandNames: Map<string, string>;
  brandTypes: string[];
  onConfirmed: (m: AdminCafe24Mall) => void;
}) {
  const [name, setName] = useState(mall.brandCandidateName ?? "");
  const [brandType, setBrandType] = useState(DEFAULT_BRAND_TYPE);
  const [editType, setEditType] = useState(mall.brandType ?? "");
  const [savingType, setSavingType] = useState(false);
  const [saving, setSaving] = useState(false);
  const existing = brandNames.get(norm(name));
  const confirmed = mall.brandId != null;

  const submit = async () => {
    const value = name.trim();
    if (!value || saving) return;
    const msg = existing
      ? `${mall.mallId} 쇼핑몰을 기존 브랜드 "${existing}"(으)로 확정할까요?`
      : `"${value}" 브랜드를 새로 만들고 ${mall.mallId} 쇼핑몰을 확정할까요?` +
        (brandType ? `\n브랜드 유형: ${brandType}` : "\n브랜드 유형: (비워 둠)");
    if (
      !window.confirm(
        `${msg}\n\n확정하면 연결한 고객(${mall.customerEmail ?? "없음"})의 자사 브랜드가 이 브랜드로 바뀌고, ` +
          `관심 브랜드에 자리가 있으면 더해집니다. 상품 수집·첫 발행은 따로 진행합니다.`,
      )
    )
      return;
    setSaving(true);
    try {
      const r = await PostConfirmCafe24Brand(
        mall.mallId,
        existing
          ? { brandName: existing }
          : { newBrandName: value, brandType: brandType || undefined },
      );
      const nextType = existing ? null : brandType || null;
      onConfirmed({
        ...mall,
        brandId: r.brandId,
        brandName: r.brandName,
        brandType: existing ? (mall.brandType ?? null) : nextType,
        brandConfirmedAt: new Date().toISOString(),
      });
      setEditType(nextType ?? "");
      alert(
        `확정했어요: ${r.brandName}${r.brandCreated ? " (새 브랜드)" : ""}\n` +
          `자사 브랜드 지정: ${r.ownBrandSet ? "예" : "아니오(연결 고객 없음)"} · ` +
          `관심 브랜드 추가: ${r.addedToPicks ? "예" : "아니오"}`,
      );
    } catch (e: any) {
      alert(e?.message || "브랜드 확정에 실패했습니다.");
    } finally {
      setSaving(false);
    }
  };

  const saveType = async () => {
    if (savingType || editType === (mall.brandType ?? "")) return;
    setSavingType(true);
    try {
      const r = await PatchCafe24BrandType(mall.mallId, editType);
      onConfirmed({ ...mall, brandType: r.brandType });
      setEditType(r.brandType ?? "");
    } catch (e: any) {
      alert(e?.message || "브랜드 유형 변경에 실패했습니다.");
      setEditType(mall.brandType ?? "");
    } finally {
      setSavingType(false);
    }
  };

  return (
    <tr>
      <td className="px-4 py-3 font-medium text-tx-strong">{mall.mallId}</td>
      <td className="px-4 py-3 text-tx-neutral">
        {STATUS_LABEL[statusOf(mall.status)] ?? mall.status}
      </td>
      <td className="px-4 py-3 text-tx-neutral">
        <div>{mall.customerEmail ?? "-"}</div>
        <div className="typo-label-xs text-tx-assistive">
          {formatDate(mall.linkedAt)}
        </div>
      </td>
      <td className="px-4 py-3">
        {confirmed ? (
          <div>
            <div className="font-medium text-tx-strong">{mall.brandName}</div>
            <div className="flex items-center gap-1.5 my-1">
              <select
                value={editType}
                onChange={(e) => setEditType(e.target.value)}
                disabled={savingType}
                className="px-2 py-1 border rounded-md typo-label-xs border-line-divider"
              >
                <option value="">유형 없음</option>
                {[...new Set([...brandTypes, ...(editType ? [editType] : [])])].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              {editType !== (mall.brandType ?? "") && (
                <button
                  onClick={saveType}
                  disabled={savingType}
                  className="px-2 py-1 typo-label-xs text-white rounded-md bg-fill-primary hover:bg-black disabled:opacity-50"
                >
                  {savingType ? "저장 중" : "유형 저장"}
                </button>
              )}
            </div>
            <div className="typo-label-xs text-tx-assistive">
              {formatDate(mall.brandConfirmedAt)}
              {mall.brandConfirmedBy ? ` · ${mall.brandConfirmedBy}` : ""}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              list="cafe24-brand-names"
              placeholder="브랜드 이름"
              className="w-full px-2.5 py-1.5 border rounded-md border-line-divider"
            />
            <div className="typo-label-xs text-tx-assistive">
              상점 이름 후보: {mall.brandCandidateName ?? "-"}
            </div>
            {name.trim() &&
              (existing ? (
                <div className="typo-label-xs text-tx-neutral">
                  기존 브랜드 “{existing}”로 확정
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="typo-label-xs text-status-error">
                    새 브랜드
                  </span>
                  <select
                    value={brandType}
                    onChange={(e) => setBrandType(e.target.value)}
                    className="px-2 py-1 border rounded-md typo-label-xs border-line-divider"
                  >
                    <option value="">유형 없음</option>
                    {brandTypes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
          </div>
        )}
      </td>
      <td className="px-4 py-3 text-right">
        {!confirmed && (
          <button
            onClick={submit}
            disabled={saving || !name.trim() || statusOf(mall.status) !== "INSTALLED"}
            className="inline-flex items-center gap-1 px-3 py-1.5 typo-title-xs text-white rounded-lg bg-fill-primary hover:bg-black disabled:opacity-50"
          >
            {saving && (
              <Icon icon="ph:spinner-gap" className="w-3.5 h-3.5 animate-spin" />
            )}
            확정
          </button>
        )}
      </td>
    </tr>
  );
}

export default function Cafe24BrandAdminPage() {
  const [malls, setMalls] = useState<AdminCafe24Mall[]>([]);
  const [menu, setMenu] = useState<BrandMenu>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([GetAdminCafe24Malls(), GetBrandList().catch(() => ({}))])
      .then(([m, b]) => {
        setMalls(m);
        setMenu(b ?? {});
      })
      .catch((e: any) => setError(e?.message || "목록을 불러오지 못했습니다."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const { brandNames, brandTypes } = useMemo(() => {
    const names = new Map<string, string>();
    const types: string[] = [];
    for (const c of menu.categories ?? []) {
      if (c.label && !types.includes(c.label)) types.push(c.label);
      for (const b of c.brands ?? []) names.set(norm(b), b);
    }
    if (!types.includes(DEFAULT_BRAND_TYPE)) types.unshift(DEFAULT_BRAND_TYPE);
    return { brandNames: names, brandTypes: types };
  }, [menu]);

  const pending = malls.filter((m) => m.brandId == null).length;

  return (
    <div className="min-h-screen px-8 py-10 mx-auto max-w-[1080px]">
      <div className="flex items-center justify-between mb-1">
        <h1 className="typo-headline text-tx-strong">카페24 쇼핑몰 브랜드 확정</h1>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-2 typo-title-sm border rounded-md border-line-divider text-tx-neutral hover:bg-surface-base disabled:opacity-50"
        >
          <Icon
            icon="ph:arrow-clockwise"
            className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
          />
          새로고침
        </button>
      </div>
      <p className="mb-6 typo-label-sm text-tx-alt">
        앱을 연결한 쇼핑몰이 어떤 브랜드인지 확인한 뒤 확정해주세요. 기존 브랜드
        이름과 같으면 그 브랜드로, 다르면 새 브랜드로 만듭니다.
        {pending > 0 && ` 확정 대기 ${pending}곳.`}
      </p>

      <datalist id="cafe24-brand-names">
        {[...brandNames.values()].map((b) => (
          <option key={b} value={b} />
        ))}
      </datalist>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-tx-assistive">
          불러오는 중...
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center gap-2 py-24 text-center">
          <Icon icon="ph:warning-circle" className="w-8 h-8 text-status-error" />
          <p className="typo-body-sm text-status-error">{error}</p>
          <p className="typo-label-xs text-tx-assistive">
            ADMIN_EMAILS에 등록된 계정으로 로그인했는지 확인해주세요.
          </p>
        </div>
      ) : malls.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-tx-assistive">
          <Icon icon="ph:tray" className="w-12 h-12 mb-3" />
          <p className="typo-body-md">연결된 쇼핑몰이 없어요</p>
        </div>
      ) : (
        <div className="overflow-hidden border rounded-xl border-line-divider">
          <table className="w-full typo-label-sm text-left">
            <thead className="bg-surface-base text-tx-assistive">
              <tr>
                <th className="px-4 py-3 font-semibold">쇼핑몰 ID</th>
                <th className="px-4 py-3 font-semibold">상태</th>
                <th className="px-4 py-3 font-semibold">연결 고객</th>
                <th className="px-4 py-3 font-semibold w-[340px]">브랜드</th>
                <th className="px-4 py-3 font-semibold text-right">처리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-divider">
              {malls.map((m) => (
                <MallRow
                  key={m.mallId}
                  mall={m}
                  brandNames={brandNames}
                  brandTypes={brandTypes}
                  onConfirmed={(u) =>
                    setMalls((prev) => prev.map((x) => (x.mallId === u.mallId ? u : x)))
                  }
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
