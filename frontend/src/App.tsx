import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "write", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "body", type: "string" }, { name: "mood", type: "string" }, { name: "isPublic", type: "bool" }], outputs: [] },
  { name: "getMyEntries", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "titles", type: "string[]" }, { name: "moods", type: "string[]" }, { name: "isPublics", type: "bool[]" }, { name: "timestamps", type: "uint256[]" }] },
  { name: "getEntry", type: "function", stateMutability: "view", inputs: [{ name: "author", type: "address" }, { name: "index", type: "uint256" }], outputs: [{ name: "title", type: "string" }, { name: "body", type: "string" }, { name: "mood", type: "string" }, { name: "isPublic", type: "bool" }, { name: "timestamp", type: "uint256" }] },
  { name: "getPublicEntries", type: "function", stateMutability: "view", inputs: [{ name: "author", type: "address" }], outputs: [{ name: "titles", type: "string[]" }, { name: "moods", type: "string[]" }, { name: "isPublics", type: "bool[]" }, { name: "timestamps", type: "uint256[]" }] },
  { name: "getEntryCount", type: "function", stateMutability: "view", inputs: [{ name: "author", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "getRecentDiarists", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "", type: "address[]" }] },
  { name: "totalEntries", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#34d399";

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"my" | "explore" | "write">("explore");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [mood, setMood] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [lookupAddr, setLookupAddr] = useState("");
  const [readIdx, setReadIdx] = useState<number | null>(null);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: totalData } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalEntries" });
  const { data: recentDiarists } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecentDiarists", args: [BigInt(20)] });
  const { data: myEntries, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyEntries", query: { enabled: !!address } });
  const { data: lookupPublic } = useReadContract({ address: ADDR, abi: ABI, functionName: "getPublicEntries", args: lookupAddr.length === 42 ? [lookupAddr as `0x${string}`] : undefined, query: { enabled: lookupAddr.length === 42 } });
  const { data: fullEntry } = useReadContract({ address: ADDR, abi: ABI, functionName: "getEntry", args: address && readIdx !== null ? [address, BigInt(readIdx)] : undefined, query: { enabled: !!address && readIdx !== null } });

  useEffect(() => { if (isSuccess) { refetch(); setTitle(""); setBody(""); setMood(""); setTxHash(undefined); setTab("my"); } }, [isSuccess]);

  function doWrite() {
    writeContract({ address: ADDR, abi: ABI, functionName: "write", args: [title, body, mood, isPublic] }, { onSuccess: h => setTxHash(h) });
  }

  const myTitles = (myEntries as any)?.[0] ?? [];
  const myMoods = (myEntries as any)?.[1] ?? [];
  const myPublics = (myEntries as any)?.[2] ?? [];
  const myTimes = (myEntries as any)?.[3] ?? [];
  const diarists = (recentDiarists as any) ?? [];

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>📔 ChainDiary</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalData?.toString() ?? "0"} entries on-chain</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["explore", "my", "write"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#94a3b8", fontWeight: 600, fontSize: 13, textTransform: "capitalize" }}>
              {t === "my" ? "My Diary" : t === "write" ? "Write Entry" : "Explore"}
            </button>
          ))}
        </div>

        {tab === "explore" && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <input value={lookupAddr} onChange={e => setLookupAddr(e.target.value)} placeholder="0x... address to read their public diary" style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "8px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
            </div>
            {lookupPublic && (lookupPublic as any)[0]?.length > 0 ? (
              <div>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Public entries by {shortAddr(lookupAddr)}</div>
                {((lookupPublic as any)[0] as string[]).map((t: string, i: number) => (
                  <div key={i} style={{ background: "#1e293b", borderRadius: 10, padding: "12px 14px", marginBottom: 8, borderLeft: `3px solid ${ACCENT}` }}>
                    <div style={{ fontWeight: 600, color: "#e2e8f0", marginBottom: 4 }}>{t}</div>
                    {(lookupPublic as any)[1][i] && <div style={{ fontSize: 12, color: "#4ade80" }}>mood: {(lookupPublic as any)[1][i]}</div>}
                    <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>{formatDistanceToNow(Number((lookupPublic as any)[3][i]))}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Recent diarists</div>
                {diarists.map((a: string, i: number) => (
                  <div key={i} onClick={() => setLookupAddr(a)} style={{ background: "#1e293b", borderRadius: 8, padding: "10px 14px", marginBottom: 6, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    <span>📔</span>
                    <span style={{ color: ACCENT, fontSize: 13 }}>{shortAddr(a)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "my" && (
          <div>
            {!address ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>Connect wallet to see your diary</div>
            ) : myTitles.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No entries yet. Start writing!</div>
            ) : (
              <div>
                {fullEntry && readIdx !== null && (
                  <div style={{ background: "#1e293b", borderRadius: 12, padding: 16, marginBottom: 16, borderLeft: `3px solid ${ACCENT}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                      <div style={{ fontWeight: 700, color: "#e2e8f0" }}>{(fullEntry as any)[0]}</div>
                      <button onClick={() => setReadIdx(null)} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer" }}>✕</button>
                    </div>
                    <div style={{ color: "#94a3b8", fontSize: 13, lineHeight: 1.6 }}>{(fullEntry as any)[1]}</div>
                    {(fullEntry as any)[2] && <div style={{ marginTop: 8, fontSize: 12, color: ACCENT }}>mood: {(fullEntry as any)[2]}</div>}
                  </div>
                )}
                {myTitles.map((_: any, i: number) => {
                  const idx = myTitles.length - 1 - i;
                  return (
                    <div key={i} onClick={() => setReadIdx(idx)} style={{ background: "#1e293b", borderRadius: 10, padding: "12px 14px", marginBottom: 8, cursor: "pointer", borderLeft: `3px solid ${myPublics[idx] ? ACCENT : "#475569"}` }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <div style={{ fontWeight: 600, color: "#e2e8f0" }}>{myTitles[idx]}</div>
                        <span style={{ fontSize: 10, color: myPublics[idx] ? ACCENT : "#475569" }}>{myPublics[idx] ? "Public" : "Private"}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                        {myMoods[idx] && <span style={{ fontSize: 12, color: "#64748b" }}>mood: {myMoods[idx]}</span>}
                        <span style={{ fontSize: 11, color: "#475569" }}>{formatDistanceToNow(Number(myTimes[idx]))}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === "write" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet to write</div> : (
              <>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Title</div>
                  <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Today's entry title..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Entry</div>
                  <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="What happened today? How are you feeling?" rows={6} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Mood tag (optional)</div>
                  <input value={mood} onChange={e => setMood(e.target.value)} placeholder="e.g. grateful, anxious, excited" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}>
                  <button onClick={() => setIsPublic(!isPublic)} style={{ padding: "6px 14px", borderRadius: 6, border: `2px solid ${isPublic ? ACCENT : "#475569"}`, background: isPublic ? ACCENT + "22" : "transparent", color: isPublic ? ACCENT : "#64748b", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                    {isPublic ? "🌐 Public" : "🔒 Private"}
                  </button>
                  <span style={{ fontSize: 12, color: "#475569" }}>{isPublic ? "Anyone can read this entry" : "Only you can read this"}</span>
                </div>
                <button onClick={doWrite} disabled={!title || !body || isPending} style={{ width: "100%", padding: 12, background: title && body ? ACCENT : "#334155", color: title && body ? "#000" : "#fff", border: "none", borderRadius: 8, cursor: title && body ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Writing..." : isSuccess ? "✅ Written!" : "Save to Chain"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
