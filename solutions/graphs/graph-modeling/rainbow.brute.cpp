// Brute force for APIO 2017 "Land of the Rainbow Gold" (small grids): marks the river cells in an R x C
// array, then for every query flood-fills the land cells of the rectangle and counts the fills.
// O(R * C) per query; no Euler's formula, no faces.
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int R, C, M, Q, r, c;
    cin >> R >> C >> M >> Q >> r >> c;
    string S;
    if (M > 0) cin >> S;
    vector<vector<char>> river(R + 2, vector<char>(C + 2, 0));
    river[r][c] = 1;
    for (char ch : S) {
        if (ch == 'N') --r;
        else if (ch == 'S') ++r;
        else if (ch == 'E') ++c;
        else --c;
        river[r][c] = 1;
    }
    while (Q--) {
        int ar, ac, br, bc;
        cin >> ar >> ac >> br >> bc;
        vector<vector<char>> seen(R + 2, vector<char>(C + 2, 0));
        int regions = 0;
        for (int i = ar; i <= br; ++i)
            for (int j = ac; j <= bc; ++j) {
                if (river[i][j] || seen[i][j]) continue;
                ++regions;
                vector<pair<int, int>> st = {{i, j}};
                seen[i][j] = 1;
                while (!st.empty()) {
                    auto [x, y] = st.back();
                    st.pop_back();
                    const int dx[4] = {-1, 1, 0, 0}, dy[4] = {0, 0, -1, 1};
                    for (int k = 0; k < 4; ++k) {
                        int nx = x + dx[k], ny = y + dy[k];
                        if (nx < ar || nx > br || ny < ac || ny > bc) continue;
                        if (river[nx][ny] || seen[nx][ny]) continue;
                        seen[nx][ny] = 1;
                        st.push_back({nx, ny});
                    }
                }
            }
        cout << regions << '\n';
    }
}
