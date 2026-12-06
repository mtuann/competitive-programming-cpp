// Problem: Missing Number
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1083
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/cpp-language/missingnumber/
// Variant: XOR instead of sum. x ^ x = 0 and XOR is order-free, so (1 ^ 2 ^ ... ^ n) ^ (all given numbers)
// leaves only the missing one. Every value stays below 2^18, so even int cannot overflow. O(n) time, O(1) memory.

#include <iostream>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;

    int missing = 0;
    for (int v = 1; v <= n; ++v) missing ^= v;
    for (int i = 0; i < n - 1; ++i) {
        int value;
        cin >> value;
        missing ^= value;
    }

    cout << missing << '\n';
    return 0;
}
