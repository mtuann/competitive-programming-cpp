// Brute force for VOI 2022 Bài 6 (Building a Matrix): build the matrix greedily in row-major order, each cell the
// smallest positive value not used by an earlier cell of its row with a coprime column index or of its column with
// a coprime row index. Greedy is lexicographically smallest because every prefix can be completed (large values
// are always free). O(m n (m + n)) gcd calls: for m n up to about 10^4.
#include <cstdio>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    int m, n;
    if (scanf("%d %d", &m, &n) != 2) return 0;
    vector<vector<int>> A(m + 1, vector<int>(n + 1, 0));
    long long S = 0;
    for (int i = 1; i <= m; ++i)
        for (int j = 1; j <= n; ++j) {
            vector<char> used(m + n + 2, 0);  // a cell has at most m + n - 2 constraints, so its value is <= m + n - 1
            for (int jj = 1; jj < j; ++jj)
                if (gcd(j, jj) == 1) used[A[i][jj]] = 1;
            for (int ii = 1; ii < i; ++ii)
                if (gcd(i, ii) == 1) used[A[ii][j]] = 1;
            int v = 1;
            while (used[v]) ++v;
            A[i][j] = v;
            S += v;
        }
    printf("%lld\n", S % 1000000007LL);
    return 0;
}
