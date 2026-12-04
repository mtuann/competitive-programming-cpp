// Template: sliding-window aggregation (SWAG), a queue with O(1) amortized fold, built from two stacks
// Signal: "push to the back, pop from the front, ask the fold of everything inside" for an operation that is
//         associative but neither selects one of its inputs (as min / max do) nor has a cheap inverse (as sum /
//         xor do): composition of affine maps, matrix product, gcd, custom nodes; for min / max the monotonic
//         deque is smaller and simpler.
// Assumes: op is associative, op(x, y) means "x first, then y" (queue order); e is its identity
//          (op(e, x) = op(x, e) = x); pop() is called only on a non-empty queue.
// Exposes: SWAG<T, Op>(e, op), push(x), pop(), fold() = op of the elements from front to back (e when empty),
//          size(), empty().
// Complexity: push and fold O(1); pop O(1) amortized (each element is moved from the back stack to the front stack
//             once); memory O(size).
// Main trap: the front stack stores SUFFIX folds in queue order, op(x, older suffix), not op(older suffix, x); with a
//            non-commutative op the wrong order gives a wrong fold that min / sum tests never show.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/monotonic-stack-queue/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/monotonic-stack-queue/queueoperateallcomposite/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

template <class T, class Op>
struct SWAG {
    T e;
    Op op;
    vector<pair<T, T>> front;  // (value, fold of this value and every value after it in queue order = below it in the stack), top = queue front
    vector<T> back;            // values in queue order, back.back() = queue back
    T back_fold;               // fold of back[0..] in order

    SWAG(T e, Op op) : e(e), op(op), back_fold(e) {}

    void push(const T &x) {
        back.push_back(x);
        back_fold = op(back_fold, x);
    }

    void pop() {
        if (front.empty()) {
            // Move the back stack: its last element is the newest, so it goes to the bottom of the front stack.
            for (int i = (int)back.size() - 1; i >= 0; --i) {
                T suffix = front.empty() ? back[i] : op(back[i], front.back().second);
                front.emplace_back(back[i], suffix);
            }
            back.clear();
            back_fold = e;
        }
        front.pop_back();
    }

    T fold() const {
        return front.empty() ? back_fold : op(front.back().second, back_fold);
    }

    int size() const { return (int)(front.size() + back.size()); }
    bool empty() const { return front.empty() && back.empty(); }
};

int main() {
    // Composition of affine maps x -> a x + b modulo 998244353: (a1, b1) then (a2, b2) = (a1 a2, a2 b1 + b2).
    const long long MOD = 998244353;
    using F = pair<long long, long long>;
    auto compose = [&](const F &f, const F &g) { return F{f.first * g.first % MOD, (g.first * f.second + g.second) % MOD}; };
    SWAG<F, decltype(compose)> q(F{1, 0}, compose);
    q.push({4, 5});
    F f = q.fold();
    cout << (f.first * 3 + f.second) % MOD << '\n';  // 17
    q.push({2, 1});
    f = q.fold();
    cout << (f.first * 2 + f.second) % MOD << '\n';  // 27 = 2 * (4 * 2 + 5) + 1
    q.pop();
    f = q.fold();
    cout << (f.first * 3 + f.second) % MOD << '\n';  // 7
    return 0;
}
