// Brute force for Swapity Swap: perform all K rounds, each reversal by explicit swaps. O(n * K); small K only.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    long long k;
    int a1, a2, b1, b2;
    cin >> n >> k >> a1 >> a2 >> b1 >> b2;
    vector<int> line(n + 1);
    for (int i = 1; i <= n; ++i) line[i] = i;
    for (long long r = 0; r < k; ++r) {
        for (int i = a1, j = a2; i < j; ++i, --j) swap(line[i], line[j]);
        for (int i = b1, j = b2; i < j; ++i, --j) swap(line[i], line[j]);
    }
    for (int i = 1; i <= n; ++i) cout << line[i] << '\n';
    return 0;
}
