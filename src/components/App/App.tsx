import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import ReactPaginateImport from "react-paginate";
import { fetchMovies, type SearchCriteria } from "../../services/movieService";
import type { Movie } from "../../types/movie";
import ErrorMessage from "../ErrorMessage/ErrorMessage";
import Loader from "../Loader/Loader";
import MovieGrid from "../MovieGrid/MovieGrid";
import MovieModal from "../MovieModal/MovieModal";
import SearchBar from "../SearchBar/SearchBar";
import css from "./App.module.css";

const emptyResultsToastId = "empty-results";

function resolvePaginationComponent(
  module: typeof ReactPaginateImport | { default: typeof ReactPaginateImport },
): typeof ReactPaginateImport {
  return "default" in module ? module.default : module;
}

// The package's CommonJS bundle can wrap its component in a default export.
const ReactPaginate = resolvePaginationComponent(ReactPaginateImport);

export default function App() {
  const [criteria, setCriteria] = useState<SearchCriteria>({
    query: "",
    page: 1,
  });
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const { data, isFetching, isError, isSuccess, isPlaceholderData, refetch } =
    useQuery({
      queryKey: ["movies", criteria.query, criteria.page],
      queryFn: ({ signal }) => fetchMovies(criteria, signal),
      enabled: criteria.query !== "",
      staleTime: 5 * 60 * 1000,
      retry: false,
      placeholderData: (previousData, previousQuery) =>
        previousQuery?.queryKey[1] === criteria.query
          ? previousData
          : undefined,
    });
  const pageCount = Math.min(data?.total_pages ?? 0, 500);

  useEffect(() => {
    if (isSuccess && !isPlaceholderData && data.results.length === 0) {
      toast.error("No movies found for your request.", {
        id: emptyResultsToastId,
      });
    }
  }, [criteria, data, isSuccess, isPlaceholderData]);

  const closeMovie = useCallback(() => setSelectedMovie(null), []);

  function searchMovies(query: string): void {
    toast.dismiss(emptyResultsToastId);
    if (query === criteria.query && criteria.page === 1 && isError) {
      void refetch();
      return;
    }
    setCriteria({ query, page: 1 });
  }

  return (
    <>
      <SearchBar onSubmit={searchMovies} />
      <main className={css.app}>
        {isFetching && <Loader />}
        {isError && <ErrorMessage />}
        {isSuccess && data.results.length > 0 && (
          <MovieGrid movies={data.results} onSelect={setSelectedMovie} />
        )}
        {isSuccess && pageCount > 1 && (
          <ReactPaginate
            pageCount={pageCount}
            pageRangeDisplayed={5}
            marginPagesDisplayed={1}
            onPageChange={({ selected }) =>
              setCriteria((previous) => ({ ...previous, page: selected + 1 }))
            }
            forcePage={criteria.page - 1}
            containerClassName={css.pagination}
            activeClassName={css.active}
            nextLabel="→"
            previousLabel="←"
            disableInitialCallback
          />
        )}
      </main>
      <footer className={css.attribution}>
        <img src="/tmdb-logo.svg" alt="TMDB" width={64} />
        <p>
          This product uses the TMDB API but is not endorsed or certified by
          TMDB.
        </p>
      </footer>
      <Toaster />
      {selectedMovie && (
        <MovieModal movie={selectedMovie} onClose={closeMovie} />
      )}
    </>
  );
}
