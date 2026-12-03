// Brute force for Counting Tilings: backtracking on the board, no profile and no DP.
// Find the first empty cell in row-major order and try the two dominoes that can cover it
// (to the right, or downwards). Exact count, printed modulo 1e9+7. Only for small boards
// (n * m <= 40: the count grows like 1.34^(n*m)).
#include <iostream>
#include <vector>

using namespace std;

int n, m;
vector<vector<bool>> used;

long long go(int k) {  // k = index of the next cell in row-major order
    while (k < n * m && used[k / m][k % m]) ++k;
    if (k == n * m) return 1;
    int r = k / m, c = k % m;
    long long total = 0;
    if (c + 1 < m && !used[r][c + 1]) {
        used[r][c] = used[r][c + 1] = true;
        total += go(k + 1);
        used[r][c] = used[r][c + 1] = false;
    }
    if (r + 1 < n) {
        used[r][c] = used[r + 1][c] = true;
        total += go(k + 1);
        used[r][c] = used[r + 1][c] = false;
    }
    return total;
}

int main() {
    cin >> n >> m;
    used.assign(n, vector<bool>(m, false));
    cout << go(0) % 1000000007LL << '\n';
    return 0;
}
