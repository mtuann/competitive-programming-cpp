// Problem: Traffic Lights
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1163
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/heaps-and-ordered-sets/trafficlights/
// Template: templates/data-structures/heap-lazy-delete.cpp (turned into a max-heap).
// Idea: positions in a set (predecessor / successor of the new light, as in the main file); the passage lengths in
// a max-heap with lazy deletion: the split passage is pushed into a second "deleted" heap, and the top is cleaned
// while it equals the top of the deleted heap. Equal lengths are fine: each deleted copy cancels one live copy.
// Complexity: O(n log n) time, O(n) memory.

#include <iostream>
#include <iterator>
#include <queue>
#include <set>

using namespace std;

struct LazyMaxHeap {
    priority_queue<int> live, deleted;
    void push(int v) { live.push(v); }
    void erase(int v) { deleted.push(v); }  // v must be a live value
    int top() {
        while (!deleted.empty() && live.top() == deleted.top()) {
            live.pop();
            deleted.pop();
        }
        return live.top();
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int x, n;
    cin >> x >> n;

    set<int> lights = {0, x};
    LazyMaxHeap gaps;
    gaps.push(x);

    for (int i = 0; i < n; ++i) {
        int p;
        cin >> p;
        auto right = lights.upper_bound(p);
        int a = *prev(right), b = *right;

        gaps.erase(b - a);
        gaps.push(p - a);
        gaps.push(b - p);
        lights.insert(p);

        cout << gaps.top() << (i + 1 < n ? ' ' : '\n');
    }
    return 0;
}
