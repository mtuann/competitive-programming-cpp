// Brute force for ABC140 E: every pair L < R, keeping the largest and second largest while R grows. O(N^2).
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> p(n);
    for (auto &x : p) cin >> x;
    long long answer = 0;
    for (int l = 0; l < n; ++l) {
        long long first = p[l], second = 0;
        for (int r = l + 1; r < n; ++r) {
            if (p[r] > first) {
                second = first;
                first = p[r];
            } else if (p[r] > second) {
                second = p[r];
            }
            answer += second;
        }
    }
    cout << answer << '\n';
    return 0;
}
