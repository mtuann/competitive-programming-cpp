// Problem: Book Shop
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1158
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/knapsack-family/bookshop/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, budget;
    cin >> n >> budget;

    vector<int> price(n + 1);  // books 1..n
    vector<int> pages(n + 1);
    for (int i = 1; i <= n; ++i) {
        cin >> price[i];
    }
    for (int i = 1; i <= n; ++i) {
        cin >> pages[i];
    }

    vector<int> dp(budget + 1, 0);
    for (int i = 1; i <= n; ++i) {
        for (int money = budget; money >= price[i]; --money) {
            dp[money] = max(dp[money], dp[money - price[i]] + pages[i]);
        }
    }

    cout << dp[budget] << '\n';
    return 0;
}
