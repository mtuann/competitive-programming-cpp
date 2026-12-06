// Brute force for CSES 1661 Subarray Sums II: try every subarray [l, r] and add its sum incrementally.
// O(n^2): too slow for n = 2e5, obviously correct for the small and edge tests. No hashing at all.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    long long x;
    cin >> n >> x;
    vector<long long> a(n);
    for (auto &v : a) cin >> v;
    long long answer = 0;
    for (int l = 0; l < n; ++l) {
        long long sum = 0;
        for (int r = l; r < n; ++r) {
            sum += a[r];
            if (sum == x) ++answer;
        }
    }
    cout << answer << '\n';
    return 0;
}
