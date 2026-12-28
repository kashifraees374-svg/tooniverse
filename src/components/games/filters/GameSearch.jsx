import { Search } from "lucide-react";
export default function GameSearch({ searchTerm, setSearchTerm }) {
  return (
    <label className="search-field">
      <Search size={20} />
      <input
        type="search"
        aria-label="Search games"
        placeholder="Find your next favorite game..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
    </label>
  );
}
