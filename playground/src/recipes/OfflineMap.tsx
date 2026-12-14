import { useEffect, useState } from "react";
import { Checkbox, DownloadButton, PressSurface, RollingNumber } from "@tideglass/react";
import { initialFile, mapView, points, route, scheduleMap, updateMap } from "./OfflineMap-model";
import "./feedback.css";

export default function OfflineMap() {
  const [file, change] = useState(initialFile);
  const view = mapView(file);
  useEffect(() => scheduleMap(file, change), [file]);
  return (
    <div className="tg-flow tg-flow-map">
      <div className="tg-flow-row">
        <strong>青屿步道 · 离线地图</strong>
        <span>
          <RollingNumber duration={135} value={file.mb} /> / 24 MB
        </span>
      </div>
      <svg viewBox="0 0 280 80" aria-hidden="true">
        <path d={route} strokeDasharray="3 5" opacity=".46" />
        <path d={route} pathLength="100" strokeDasharray={view.progress + " 100"} />
        {points.map(([x, y], index) => (
          <circle key={index} cx={x} cy={y} r="4" />
        ))}
      </svg>
      <div className="tg-flow-row">
        <span role="status">{view.label}</span>
        <DownloadButton
          label="青屿步道"
          state={file.state}
          value={view.progress}
          disabled={file.open}
          onAction={(action) => change(updateMap(file, action))}
        />
      </div>
      <div className="tg-flow-row">
        {file.state === "success" ? (
          <>
            <span>{file.open ? "码头 → 海湾 → 松林 → 灯塔" : "点击对勾查看路线"}</span>
            <PressSurface onClick={() => change(initialFile)}>重置</PressSurface>
          </>
        ) : (
          <>
            <label className="tg-flow-check">
              <Checkbox
                checked={file.fail}
                disabled={view.active}
                onCheckedChange={(fail) => change({ ...file, fail })}
              />
              模拟校验失败
            </label>
            {view.active && <PressSurface onClick={() => change(updateMap(file, "cancel"))}>取消</PressSurface>}
          </>
        )}
      </div>
    </div>
  );
}
