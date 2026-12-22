import { useEffect } from 'react'
import { CircleExclamationPoint, LoaderCircle, RefreshCw } from 'lucide-react'
import BoardView from './components/BoardView'
import Header from './components/Header'
import ListView from './components/ListView'
import TaskDrawer from './components/TaskDrawer'
import { useTaskStore } from './store/useTaskStore'

export default function App() {
  const init = useTaskStore((s) => s.init)
  const status = useTaskStore((s) => s.status)
  const error = useTaskStore((s) => s.error)
  const boardId = useTaskStore((s) => s.boardId)
  const viewMode = useTaskStore((s) => s.viewMode)
  const sortBy = useTaskStore((s) => s.sortBy)

  useEffect(() => {
    void init()
  }, [init])

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-neutral-500">
        <LoaderCircle className="size-6 animate-spin" aria-hidden />
        <p className="text-sm">
          Loading board <span className="font-mono">{boardId}</span>…
        </p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div role="alert" className="w-full max-w-md rounded-lg border border-red-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-red-700">
            <CircleExclamationPoint className="size-5" aria-hidden />
            <h1 className="font-semibold">Couldn't load this board</h1>
          </div>
          <p className="mt-2 text-sm break-words text-neutral-600">{error}</p>
          <button
            type="button"
            onClick={() => void init()}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-700"
          >
            <RefreshCw className="size-4" aria-hidden />
            Try again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main
        className={
          viewMode === 'list' ? 'mx-auto max-w-5xl px-4 py-6 sm:px-6' : 'px-4 py-6 sm:px-6'
        }
      >
        {sortBy !== 'manual' && (
          <p className={`mb-3 text-xs text-neutral-500 ${viewMode === 'board' ? 'mx-auto max-w-5xl' : ''}`}>
            Sorted by {sortBy === 'dueDate' ? 'due date' : 'title'}. Switch Sort to Manual to drag tasks.
          </p>
        )}
        {viewMode === 'list' ? <ListView /> : <BoardView />}
      </main>
      <TaskDrawer />
    </div>
  )
}
