import type { SubmitEventHandler } from "react";
import "../App.css";

type SearchFormProps = {
  title: string;
  onChangeTitle: (title: string) => void;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
  onClear: () => Promise<void>;
  loading: boolean;
};

const SearchForm = ({ title, onChangeTitle, onSubmit, onClear, loading }: SearchFormProps) => {
  return (
    <form
      role="search"
      aria-label="Task search"
      onSubmit={(e) => {
        if (!title.trim() || loading) {
          e.preventDefault();
          return;
        }
        return onSubmit(e);
      }}
      className="searchConntent"
    >
      <input
        type="search"
        aria-label="Search tasks by title"
        placeholder="Search"
        value={title}
        onChange={(e) => onChangeTitle(e.target.value)}
      />
      <button type="submit" disabled={loading || !title.trim()}>
        Search
      </button>
      <button type="button" onClick={onClear} disabled={loading}>
        Clear search
      </button>
    </form>
  );
};

export default SearchForm;
