import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

interface AccessibleDialogProps {
  children: ReactNode;
  labelledBy: string;
  onClose: () => void;
}

export const AccessibleDialog = ({
  children,
  labelledBy,
  onClose,
}: AccessibleDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      className="m-auto max-h-[90vh] max-w-[calc(100vw-2rem)] overflow-visible bg-transparent p-0 backdrop:bg-black/50"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </dialog>
  );
};
