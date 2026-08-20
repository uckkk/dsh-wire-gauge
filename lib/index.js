import { defineTool } from "@deepseek-ai/dsh-tools";

const name = "电线线径选择";
const inject = ["tools"];

async function apply(ctx, _config) {
  ctx.tools.register(defineTool({
    name: "wire_gauge",
    description: "电线线径选择：按参数精确计算，返回详细结果。",
    parameters: {"current_a":{"type":"number","required":true,"description":"负载电流（安）"},"conduit":{"type":"boolean","description":"是否穿管敷设（降容）"},"length_m":{"type":"number","description":"线路长度（米），用于压降校核"},"voltage":{"type":"number","description":"电压，默认220"}},
    output: { schema: { type: "object", additionalProperties: false, properties: { output: { type: "json" } } }, render: (_a, v) => [{ type: "text", text: typeof v.output === "string" ? v.output : JSON.stringify(v.output, null, 2) }] },
    execute: async (args) => ((a) => {
  const r2 = (x) => Math.round(x * 100) / 100;
  const i = Number(a.current_a), conduit = a.conduit === true, len = Number(a.length_m || 0), v = Number(a.voltage || 220);
  // 铜芯载流量（明敷/穿管，近似）
  const table = [[1.5, 14, 11], [2.5, 22, 16], [4, 30, 22], [6, 38, 28], [10, 52, 38], [16, 70, 52], [25, 90, 68]];
  const eff = conduit ? i / 0.8 : i;
  let chosen = null;
  for (const [mm2, open, tube] of table) { if (eff <= (conduit ? tube : open)) { chosen = mm2; break; } }
  chosen = chosen || 25;
  // 压降估算（铜 电阻率 0.0175 Ω·mm²/m，回路长度×2）
  if (chosen) {
    const R = 0.0175 * (len * 2) / chosen;
    const drop = R * i;
    const pct = drop / v * 100;
    return { output: { current_a: i, conduit: !!conduit, length_m: len, recommended_mm2: chosen, voltage_drop_v: r2(drop), voltage_drop_pct: r2(pct), note: "铜芯载流量参考（明敷/穿管）：1.5mm² 14/11A、2.5 22/16A、4 30/22A、6 38/28A、10 52/38A、16 70/52A、25 90/68A。穿管降容约20%，长距离需校核压降(建议<5%)。" } };
  }
  return { output: { current_a: i, recommended_mm2: chosen } };
})(args),
  }));
}

export { apply, inject, name };
