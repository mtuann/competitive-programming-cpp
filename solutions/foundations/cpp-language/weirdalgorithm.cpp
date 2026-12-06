// Problem: Weird Algorithm
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1068
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/cpp-language/weirdalgorithm/
// Idea: simulate the rule (halve an even n, replace an odd n by 3n + 1) and print every value up to 1.
// Values reach about 5.7e10 for n <= 1e6 (n = 704511): long long.

#include <iostream>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    long long n;
    cin >> n;

    while (true) {
        cout << n;
        if (n == 1) break;
        cout << ' ';
        if (n % 2 == 0) {
            n /= 2;
        } else {
            n = 3 * n + 1;
        }
    }

    cout << '\n';
    return 0;
}
