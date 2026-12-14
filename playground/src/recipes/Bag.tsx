import { useId, useState } from "react";
import {
  ActionButton,
  DropletBurst,
  FlyToTarget,
  MotionCue,
  PressSurface,
  RollingNumber,
  type FeedbackState,
} from "@tideglass/react/motion";
import { checkStock, resizeBag, souvenirs, summary } from "./Bag-model";
import "./feedback.css";

export default function Bag() {
  const target = useId();
  const [items, setItems] = useState(souvenirs);
  const [state, change] = useState<FeedbackState>("idle");
  const { count, amount, over } = summary(items);
  const busy = state === "pending" || state === "success";
  const adjust = (index: number, delta: 1 | -1) => setItems((old) => resizeBag(old, index, delta));

  return (
    <div className="tg-flow tg-flow-bag">
      <div className="tg-flow-row">
        <strong>海岸纪念铺</strong>
        <MotionCue trigger={count} effect="squish">
          <span id={target} className="tg-flow-count">
            购物袋 <RollingNumber value={count} announce />
          </span>
        </MotionCue>
      </div>
      {items.map((item, i) => (
        <div key={item.name} className="tg-flow-row tg-flow-product">
          <span>
            {item.name}
            <small>¥{(item.price / 100).toFixed(2)}</small>
          </span>
          <div className="tg-flow-step">
            <PressSurface aria-label={"减少" + item.name} disabled={busy || !item.count} onClick={() => adjust(i, -1)}>
              −
            </PressSurface>
            <RollingNumber value={item.count} />
            <FlyToTarget targetId={target} trigger={item.added} size={32}>
              <PressSurface
                aria-label={"增加" + item.name}
                disabled={busy || item.count >= 9}
                onClick={() => adjust(i, 1)}
              >
                ＋
              </PressSurface>
            </FlyToTarget>
          </div>
        </div>
      ))}
      <div className="tg-flow-row">
        <strong>
          合计 ¥<RollingNumber value={amount} decimals={2} />
        </strong>
        <span className="tg-flow-checkout">
          <ActionButton
            label="核对库存"
            pendingLabel="核对中"
            successLabel="库存充足"
            retryLabel="重新核对"
            disabled={!count}
            action={(signal) => checkStock(items, signal)}
            cancelable
            onStateChange={change}
          />
          {state === "success" && <DropletBurst />}
        </span>
      </div>
      <small role="status">
        {state === "error" && over ? "库存不足，每种请减至 3 件以内。" : "每种限 3 件，仅模拟库存核对。"}
      </small>
    </div>
  );
}
