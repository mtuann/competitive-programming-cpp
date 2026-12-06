// Problem: Missing Number
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1083
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/cpp-language/missingnumber/
// Idea: the answer is (1 + 2 + ... + n) minus the sum of the n - 1 given numbers.
// n * (n + 1) / 2 reaches about 2e10 for n = 2e5: long long. O(n) time, O(1) memory.

#include <iostream>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    long long n;
    cin >> n;

    long long missing = n * (n + 1) / 2;
    for (long long i = 0; i < n - 1; ++i) {
        long long value;
        cin >> value;
        missing -= value;
    }

    cout << missing << '\n';
    return 0;
}
