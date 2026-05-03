"use client";

import { useRef, useTransition } from "react";
import { addCommentAction, deleteCommentAction } from "@/app/recipes/[id]/actions";

export function CommentForm({ recipeId }: { recipeId: string }) {
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await addCommentAction(recipeId, formData);
      if (result?.error) {
        alert(result.error);
      } else {
        formRef.current?.reset();
      }
    });
  }

  return (
    <form ref={formRef} action={handleSubmit} className="mt-4 flex gap-3">
      <input
        name="content"
        type="text"
        placeholder="Add a comment..."
        required
        maxLength={1000}
        className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2 disabled:bg-slate-50 disabled:text-slate-500"
        disabled={isPending}
      />
      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-70"
      >
        {isPending ? "Posting..." : "Post"}
      </button>
    </form>
  );
}

export function DeleteCommentButton({ commentId }: { commentId: string }) {
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (!confirm("Are you sure you want to delete this comment?")) return;
    startTransition(async () => {
      const result = await deleteCommentAction(commentId);
      if (result?.error) {
        alert(result.error);
      }
    });
  }

  return (
    <button
      onClick={handleDelete}
      disabled={isPending}
      className="text-xs font-medium text-slate-400 hover:text-red-600 transition-colors disabled:opacity-50"
    >
      Delete
    </button>
  );
}
