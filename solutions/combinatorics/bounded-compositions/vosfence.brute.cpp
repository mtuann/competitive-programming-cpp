// Brute force for VNOJ VOSFENCE: enumerate every fence (every arrangement of W white, B blue and
// R red bars) and test both rules directly:
//   - every window of K consecutive bars holds a blue or a red bar (no K whites in a row);
//   - exactly M adjacent pairs are blue-red or red-blue.
// Small inputs only (W + B + R <= 12).
#include <iostream>
#include <string>
using namespace std;

int W, B, R, K, M;
long long total = 0;
string fence;

void go(int w, int b, int r) {
    if (w == 0 && b == 0 && r == 0) {
        int run = 0, pairs = 0;
        bool ok = true;
        for (size_t i = 0; i < fence.size(); ++i) {
            run = fence[i] == 'W' ? run + 1 : 0;
            if (run >= K) ok = false;
            if (i > 0 && fence[i] != 'W' && fence[i - 1] != 'W' && fence[i] != fence[i - 1]) ++pairs;
        }
        if (ok && pairs == M) ++total;
        return;
    }
    const char colors[3] = {'W', 'B', 'R'};
    int left[3] = {w, b, r};
    for (int c = 0; c < 3; ++c) {
        if (left[c] == 0) continue;
        fence.push_back(colors[c]);
        go(w - (c == 0), b - (c == 1), r - (c == 2));
        fence.pop_back();
    }
}

int main() {
    cin >> W >> B >> R >> K >> M;
    go(W, B, R);
    cout << total % 1000000007 << '\n';
    return 0;
}
