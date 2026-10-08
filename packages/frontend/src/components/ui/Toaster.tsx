import { Toast } from "@base-ui/react/toast";
import { css } from "../../../styled-system/css";

export type ToastActionData = {
  actionLabel: string;
  onAction: () => void;
};

const viewportStyle = css({
  position: "fixed",
  bottom: 4,
  right: 4,
  display: "flex",
  flexDirection: "column",
  gap: 2,
  zIndex: 100,
  outline: "none",
});

const toastStyle = css({
  display: "flex",
  alignItems: "center",
  gap: 3,
  backgroundColor: "gray.2",
  color: "gray.12",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "gray.7",
  borderRadius: 3,
  boxShadow: "lg",
  px: 3,
  py: 2,
  minWidth: "16rem",
});

const titleStyle = css({
  flex: 1,
  fontSize: 2,
});

const actionStyle = css({
  color: "blue.11",
  fontWeight: "semibold",
  cursor: "pointer",
  borderRadius: 2,
  px: 1,
  "@media (hover: none)": { minHeight: 11 },
});

function Toasts() {
  const { useToastManager } = Toast;
  const { toasts } = useToastManager<ToastActionData>();
  return (
    <Toast.Viewport className={viewportStyle}>
      {toasts.map((toast) => (
        <Toast.Root key={toast.id} toast={toast} className={toastStyle}>
          <Toast.Title className={titleStyle}>{toast.title}</Toast.Title>
          {toast.data && (
            <Toast.Action
              className={actionStyle}
              onClick={() => {
                toast.data?.onAction();
              }}
            >
              {toast.data.actionLabel}
            </Toast.Action>
          )}
          <Toast.Close aria-label="Dismiss" className={actionStyle}>
            ×
          </Toast.Close>
        </Toast.Root>
      ))}
    </Toast.Viewport>
  );
}

/**
 * Toast host: mount once above the router (Layout) so archive/restore
 * feedback survives navigation. Undo-style actions ride on toast `data`.
 */
export function ToasterHost({ children }: { children: React.ReactNode }) {
  return (
    <Toast.Provider>
      {children}
      <Toasts />
    </Toast.Provider>
  );
}
