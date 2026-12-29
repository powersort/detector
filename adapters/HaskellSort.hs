-- Sorts every probe on stdin with Haskell's Data.List.sortBy and prints which elements it compared. See README.md for the format.
-- The sort is lazy: elements are compared as the sorted list is read from its beginning.      ghc -O0 HaskellSort.hs
import Control.Exception (evaluate)
import Data.IORef
import Data.List (sortBy)
import System.IO
import System.IO.Unsafe (unsafePerformIO)

cap :: Int
cap = 50      -- write down at most 50 n questions for n elements

main :: IO ()
main = do hSetBuffering stdout (BlockBuffering Nothing); input <- getContents; mapM_ go (lines input)

go :: String -> IO ()
go line@('#' : _) = putStrLn line
go line = do
  asked <- newIORef []
  let cmp (k, i) (l, j) = unsafePerformIO (modifyIORef' asked ((i, j) :) >> return (compare (k :: Int) l)) :: Ordering
      {-# NOINLINE cmp #-}
      sorted = sortBy cmp (zip (map read (words line)) [0 :: Int ..])      -- <-- put the sort to be tested here
  _ <- evaluate (sum (map snd sorted))
  pairs <- readIORef asked
  putStrLn (unwords (concat [[show i, show j] | (i, j) <- take (cap * length sorted) (reverse pairs)] ++ ["|"] ++ map (show . snd) sorted))
