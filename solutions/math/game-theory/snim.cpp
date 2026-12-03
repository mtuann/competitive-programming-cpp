// Problem: S-Nim
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/snim
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/game-theory/snim/
// Idea: sg[x] = mex of sg[x - s] over the moves s <= x (table indexed by the heap size, 0..max heap);
//       a position is losing exactly when the xor of sg over its heaps is 0.

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

vector<int> compute_grundy(int max_heap, vector<int> moves) {
    sort(moves.begin(), moves.end());
    moves.erase(unique(moves.begin(), moves.end()), moves.end());
    vector<int> sg(max_heap + 1, 0);
    vector<int> seen((int)moves.size() + 1, -1);  // the mex is at most |moves|
    for (int x = 1; x <= max_heap; ++x) {
        for (int s : moves) {
            if (s > x) break;
            int g = sg[x - s];
            if (g < (int)seen.size()) seen[g] = x;
        }
        int mex = 0;
        while (seen[mex] == x) ++mex;
        sg[x] = mex;
    }
    return sg;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int k;
    cin >> k;
    vector<int> moves(k);
    for (int& s : moves) cin >> s;

    int m;
    cin >> m;
    vector<vector<int>> positions(m);
    int max_heap = 0;
    for (auto& heaps : positions) {
        int l;
        cin >> l;
        heaps.resize(l);
        for (int& h : heaps) {
            cin >> h;
            max_heap = max(max_heap, h);
        }
    }

    vector<int> sg = compute_grundy(max_heap, moves);  // one table for every position
    for (const auto& heaps : positions) {
        int x = 0;
        for (int h : heaps) x ^= sg[h];
        cout << (x != 0 ? 'W' : 'L');
    }
    cout << '\n';
    return 0;
}
