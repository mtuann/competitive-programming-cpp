// Template: a queue of lines with "minimum at x" queries: two stacks, each an undoable lower envelope.
// Signal: a sliding window of lines (push at the back, pop at the front) and min_j(m_j * x + b_j) over the window
//   at any x; the minimum over a set has no inverse, so a pop cannot be "subtracted" (e.g. JOI 2026 Baker).
// State: UndoHull is a stack: an array h[0..sz) of the lower envelope plus one undo record per push (old size,
//   the slot it overwrote, the line that was there). HullQueue keeps a back hull (with its raw lines) and a front
//   hull; when the front is empty, a pop rebuilds the front from the back's raw lines, newest first.
// Assumes: lines enter the queue with STRICTLY DECREASING slopes; integers with |m * x + b| fitting in long long at
//   every query x (cross products are compared in __int128); query and pop only on a non-empty queue.
// Exposes: UndoHull with push(m, b), undo(), query(x), size(), clear();
//   HullQueue with push(m, b), pop(), query(x), size().
// Complexity: UndoHull push O(log n) worst case (binary search for the insertion slot), undo O(1), query O(log n);
//   HullQueue O(log n) amortized per push and pop (each line is pushed twice and undone once), O(log n) per query.
// Main trap: copying the back hull to the front instead of rebuilding it from the raw lines (the hull has lost the
//   lines that the front pops will need), and undo records that save the popped lines one by one: fine inside this
//   queue, but Theta(n) per step when pushes and undos interleave (tree DFS); the binary-search slot is O(log n).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/cht-li-chao/

#include <cassert>
#include <iostream>
#include <vector>

using namespace std;

struct UndoHull {
    struct Line {
        long long m, b;
        long long eval(long long x) const { return m * x + b; }
    };
    struct Record {
        int old_size, pos;
        Line old;  // the line that was in h[pos] before the push (meaningless if pos was past the end)
    };
    vector<Line> h;  // h[0..sz) is the envelope, slopes strictly decreasing; h[sz..] keeps lines for undo
    vector<Record> log;
    int sz = 0;

    // b (the middle line) is useless if c overtakes a no later than b does: x(a, c) <= x(a, b).
    static bool useless(const Line &a, const Line &b, const Line &c) {
        return (__int128)(c.b - a.b) * (a.m - b.m) <= (__int128)(b.b - a.b) * (a.m - c.m);
    }

    void push(long long m, long long b) {
        Line l{m, b};
        assert(sz == 0 || h[sz - 1].m > m);
        // h[j] (j >= 1) stays iff !useless(h[j - 1], h[j], l); the lines that stay are a prefix, so binary search
        // the first j that goes. h[0] always stays (it is the best line far to the left).
        int lo = 1, hi = sz;  // answer in [1, sz]; sz means "nothing goes"
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (useless(h[mid - 1], h[mid], l)) hi = mid;
            else lo = mid + 1;
        }
        int pos = sz == 0 ? 0 : lo;
        if (pos == (int)h.size()) h.push_back(l);
        log.push_back({sz, pos, h[pos]});
        h[pos] = l;
        sz = pos + 1;
    }

    void undo() {
        assert(!log.empty());
        Record r = log.back();
        log.pop_back();
        h[r.pos] = r.old;
        sz = r.old_size;
    }

    long long query(long long x) const {
        assert(sz > 0);
        // h[j + 1](x) <= h[j](x) iff x is at or right of their crossing; crossings increase along the hull.
        int lo = 0, hi = sz - 1;
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (h[mid + 1].eval(x) <= h[mid].eval(x)) lo = mid + 1;
            else hi = mid;
        }
        return h[lo].eval(x);
    }

    int size() const { return (int)log.size(); }  // number of pushes not yet undone
    void clear() { sz = 0, log.clear(); }
};

struct HullQueue {
    UndoHull front, back;  // front holds the mirrored lines (-m, b): m*x + b = (-m)*(-x) + b
    vector<UndoHull::Line> back_raw;

    void push(long long m, long long b) {
        back.push(m, b);
        back_raw.push_back({m, b});
    }

    void pop() {
        if (front.size() == 0) {
            assert(!back_raw.empty());
            // newest first: the oldest line is pushed last, so it is the first one undone
            for (int k = (int)back_raw.size() - 1; k >= 0; --k) front.push(-back_raw[k].m, back_raw[k].b);
            back.clear();
            back_raw.clear();
        }
        front.undo();
    }

    long long query(long long x) const {
        assert(size() > 0);
        if (front.size() == 0) return back.query(x);
        if (back.size() == 0) return front.query(-x);
        return min(front.query(-x), back.query(x));
    }

    int size() const { return front.size() + back.size(); }
};

int main() {
    // The window slides over the lines y = -i*x + Y_i; JOI 2026 Baker, sample 1, plan "A = 2, B = 3":
    // Y = T + L = 6 8 9 14, the customers 0..2 are in the window, min(Y_i - 2i) = 5 -> floor((5 - 3) / 2) + 2 = 3.
    long long Y[] = {6, 8, 9, 14};
    HullQueue q;
    for (int i = 0; i < 3; ++i) q.push(-i, Y[i]);
    cout << q.query(2) << '\n';  // 5
    q.pop();                     // customer 0 leaves the window
    q.push(-3, Y[3]);
    cout << q.query(2) << '\n';  // min(8 - 2, 9 - 4, 14 - 6) = 5
    return 0;
}
