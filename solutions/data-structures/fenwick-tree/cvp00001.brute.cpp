// Brute force for VN SPOJ CVP00001 (Ô ăn quan): play every move stone by stone on a copy of the board.
// Rules from the statement (sowing starts at the next cell; every query restarts from the original board):
//   pick up every stone of the current cell and drop them one by one into the following cells, going
//   around the circle (the picked cell receives stones again on full laps); look at the cell after the
//   last stone: if it has stones, pick it up and continue; if it is empty, capture the cell after it
//   (stop if that one is empty too: the statement leaves this case open), and keep capturing while
//   "empty cell, then a cell with stones" repeats. Print the stones captured. Every query starts from the original board.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> initial(n + 1);
    for (int i = 1; i <= n; ++i) cin >> initial[i];
    auto next = [&](int p) { return p == n ? 1 : p + 1; };
    int start;
    while (cin >> start && start != 0) {
        vector<long long> b = initial;
        long long eaten = 0;
        int pos = start;
        while (true) {
            long long stones = b[pos];
            b[pos] = 0;
            int cur = pos;
            for (long long s = 0; s < stones; ++s) {
                cur = next(cur);
                ++b[cur];
            }
            int empty = next(cur);
            if (b[empty] > 0) {
                pos = empty;
                continue;
            }
            while (b[empty] == 0) {
                int take = next(empty);
                if (b[take] == 0) break;
                eaten += b[take];
                b[take] = 0;
                empty = next(take);
            }
            break;
        }
        cout << eaten << '\n';
    }
    return 0;
}
