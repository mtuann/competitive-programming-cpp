// Problem: Traffic Lights
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1163
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/heaps-and-ordered-sets/trafficlights/

#include <iostream>
#include <iterator>
#include <set>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int x, n;
    cin >> x >> n;

    set<int> lights = {0, x};       // positions, kept sorted: neighbours are predecessor / successor
    multiset<int> gaps = {x};       // lengths of the passages between neighbouring lights (duplicates matter)

    for (int i = 0; i < n; ++i) {
        int p;
        cin >> p;
        auto right = lights.upper_bound(p);   // first light after p
        auto left = prev(right);              // last light before p
        int a = *left, b = *right;

        gaps.erase(gaps.find(b - a));         // erase ONE copy of the split passage
        gaps.insert(p - a);
        gaps.insert(b - p);
        lights.insert(p);

        cout << *gaps.rbegin() << (i + 1 < n ? ' ' : '\n');
    }
    return 0;
}
