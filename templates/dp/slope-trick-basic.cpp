// Template: slope trick for convex piecewise-linear DP
// Signal: the DP state is one convex function f(x) of an integer coordinate, updated by hinge penalties
//         max(0, x - a), max(0, a - x), |x - a|, prefix / suffix minima and sliding-window minima.
// Assumes: x is an integer coordinate (no array indexing); every breakpoint is an integer and all values fit
//          in long long. The structure stores
//            f(x) = min_f + sum over l in L of max(0, l - x) + sum over r in R of max(0, x - r),
//          with max(L) <= min(R); [max L, min R] is the set of minimizers (an empty heap means -inf / +inf).
//          A start "f = 0 at x0, +inf elsewhere" is seeded as many copies of x0 in both heaps (one more than
//          the number of later hinge updates is enough).
// Exposes: add_const(c), add_x_minus_a(a), add_a_minus_x(a), add_abs(a), prefix_min(), suffix_min(),
//          shift_min(dl, dr), expand_argmin_by(d), seed_argmin_point(a, copies), min_value(),
//          argmin_interval(), value_at(x) (O(|L| + |R|), for checks and final answers);
//          isotonic_l1_fit(a): the least sum |a_i - b_i| over non-decreasing b, and one optimal b
//          (0-based vectors; for strictly increasing integers fit a_i - i and add i back).
// Complexity: O(log n) per hinge update, O(1) per shift / prefix / suffix min (clear is O(size) but each
//             breakpoint is cleared once), O(n) memory for n breakpoints.
// Main trap: swapping the two one-sided hinges, or pushing a raw coordinate into a heap without subtracting
//            the heap's lazy offset.
// Demo input: none (|x - 4| + |x - 1|, widened by 2, plus max(0, x - 5)).
// Demo output: "3" then "-1 5" (the minimum value and the minimizer interval).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/slope-trick/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/slope-trick/snuketoon/

#include <algorithm>
#include <cassert>
#include <functional>
#include <iostream>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

struct SlopeTrick {
    long long min_f = 0;
    long long add_left = 0;   // lazy offset of every breakpoint in L
    long long add_right = 0;  // lazy offset of every breakpoint in R
    priority_queue<long long> left;                                    // L, max-heap
    priority_queue<long long, vector<long long>, greater<long long>> right;  // R, min-heap

    void add_const(long long c) { min_f += c; }

    // f(x) += max(0, x - a)
    void add_x_minus_a(long long a) {
        if (!left.empty()) min_f += max(0LL, top_left() - a);
        push_left(a);
        push_right(pop_left());
    }

    // f(x) += max(0, a - x)
    void add_a_minus_x(long long a) {
        if (!right.empty()) min_f += max(0LL, a - top_right());
        push_right(a);
        push_left(pop_right());
    }

    // f(x) += |x - a|
    void add_abs(long long a) {
        add_x_minus_a(a);
        add_a_minus_x(a);
    }

    // f(x) <- min over y <= x of f(y): the right part becomes flat
    void prefix_min() {
        while (!right.empty()) right.pop();
    }

    // f(x) <- min over y >= x of f(y): the left part becomes flat
    void suffix_min() {
        while (!left.empty()) left.pop();
    }

    // f(x) <- min over y in [x - dr, x - dl] of f(y): a minimizer at y may move anywhere in [y + dl, y + dr]
    void shift_min(long long dl, long long dr) {
        assert(dl <= dr);
        add_left += dl;
        add_right += dr;
    }

    // f(x) <- min over |y - x| <= d of f(y)
    void expand_argmin_by(long long d) { shift_min(-d, d); }

    void seed_argmin_point(long long a, int copies) {
        while (copies-- > 0) {
            push_left(a);
            push_right(a);
        }
    }

    long long min_value() const { return min_f; }

    pair<long long, long long> argmin_interval() const {
        static constexpr long long INF = numeric_limits<long long>::max() / 4;
        return {left.empty() ? -INF : top_left(), right.empty() ? INF : top_right()};
    }

    long long value_at(long long x) const {
        long long v = min_f;
        auto l = left;
        auto r = right;
        for (; !l.empty(); l.pop()) v += max(0LL, l.top() + add_left - x);
        for (; !r.empty(); r.pop()) v += max(0LL, x - (r.top() + add_right));
        return v;
    }

private:
    void push_left(long long x) { left.push(x - add_left); }
    void push_right(long long x) { right.push(x - add_right); }
    long long top_left() const { return left.top() + add_left; }
    long long top_right() const { return right.top() + add_right; }
    long long pop_left() {
        long long x = top_left();
        left.pop();
        return x;
    }
    long long pop_right() {
        long long x = top_right();
        right.pop();
        return x;
    }
};

// Non-decreasing b minimizing sum |a_i - b_i|: f_i(x) = |x - a_i| + min over y <= x of f_{i-1}(y) keeps only L
// (prefix_min empties R). opt_i = max L after step i is a minimizer of f_i; b_i = min(opt_i, b_{i+1}) walks back.
pair<long long, vector<long long>> isotonic_l1_fit(const vector<long long>& a) {
    int n = (int)a.size();
    priority_queue<long long> left;
    vector<long long> opt(n), b(n);
    long long cost = 0;
    for (int i = 0; i < n; ++i) {
        left.push(a[i]);
        if (left.top() > a[i]) {  // the x - a part cuts at max L; max L leaves for R, which prefix_min drops
            cost += left.top() - a[i];
            left.pop();
            left.push(a[i]);
        }
        opt[i] = left.top();
    }
    for (int i = n - 1; i >= 0; --i) b[i] = i + 1 < n ? min(opt[i], b[i + 1]) : opt[i];
    return {cost, b};
}

int main() {
    SlopeTrick st;
    st.add_abs(4);
    st.add_abs(1);
    st.expand_argmin_by(2);
    st.add_x_minus_a(5);

    auto [l, r] = st.argmin_interval();
    cout << st.min_value() << '\n';
    cout << l << ' ' << r << '\n';
    return 0;
}
