// Problem: Tricolor Pyramid
// Judge: AtCoder (ARC117 C)
// Source URL: https://atcoder.jp/contests/arc117/tasks/arc117_c
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/lucas-theorem/tricolorpyramid/
// Limits: 1 <= N <= 4 * 10^5 blocks, colors B, W, R; each block above two neighbours has their color if they
//         are equal and the third color otherwise; print the color of the top block.
// Idea: B, W, R = 0, 1, 2 makes the rule top = -(x + y) mod 3, so the top is
//       (-1)^(N-1) * sum C(N-1, i) c_i mod 3; C(N-1, i) mod 3 by Lucas (the factorials are 0 mod 3).

#include <iostream>
#include <string>

using namespace std;

int small_binom3(int n, int k) {  // C(n, k) mod 3 for 0 <= n, k < 3
    static const int c[3][3] = {{1, 0, 0}, {1, 1, 0}, {1, 2, 1}};
    return c[n][k];
}

int binom3(int n, int k) {  // Lucas: multiply the binomials of the base-3 digits
    int r = 1;
    while (n > 0 || k > 0) {
        int ni = n % 3, ki = k % 3;
        if (ki > ni) return 0;
        r = r * small_binom3(ni, ki) % 3;
        n /= 3, k /= 3;
    }
    return r;
}

int main() {
    int n;
    string s;
    cin >> n >> s;
    const string colors = "BWR";
    int sum = 0;
    for (int i = 0; i < n; ++i) sum = (sum + binom3(n - 1, i) * (int)colors.find(s[i])) % 3;
    if ((n - 1) % 2 == 1) sum = (3 - sum) % 3;  // the sign (-1)^(N-1)
    cout << colors[sum] << '\n';
    return 0;
}
